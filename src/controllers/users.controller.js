const bcrypt = require('bcrypt');
const crypto = require('node:crypto');
const { unauthorized, badRequest } = require('@hapi/boom');

require('dotenv').config();

const { DEFAULT_SALT_ROUNDS, DB_TABLES, JWT_LIFETIME } = require('../constants');
const { database } = require('../database');
const { generateJWT, parseToken } = require('../utils');

const salt = bcrypt.genSaltSync(DEFAULT_SALT_ROUNDS);
const jwtSecret = process.env.JWT_SECRET;
const jwtRefreshSecret = process.env.JWT_REFRESH_SECRET;

class UsersController {

	constructor(table) {
		this.usersTable = table || DB_TABLES.USERS;
	}

	async signUp (data) {
		const { id, password } = data;
		const passwordHashed = await bcrypt.hash(password, salt);

		const user = await this.getById(id);
		
		if (user) throw badRequest('User with this login already exists');

		await database(this.usersTable).insert({
			id, password: passwordHashed
		});

		return this.getTokens({ id, session_id: crypto.randomUUID() });
	}

	async signIn (data) {
		const { id, password } = data;
    
		const user = await this.getById(id);
		if (!user) throw unauthorized('Auth failed');
    
		const userPassword = user.password;
		const isValidPassword = await bcrypt.compare(password, userPassword);
		
		if (isValidPassword) {
			const payload = { id: user.id, session_id: crypto.randomUUID() };
			return this.getTokens(payload);
		} else {
			throw unauthorized('Auth failed');
		}
	}

	async getById (id) {
		return await database(this.usersTable).where({ id }).first();
	}

	async insertRefreshToken (token, user_id, session_id) {
		await database(DB_TABLES.REFRESH_TOKENS)
			.insert({ token, user_id, session_id })
			.onConflict('session_id')
			.merge({ token, user_id });
	}

	async refreshToken (token) {
		const payload = parseToken(token, jwtRefreshSecret);

		if (!payload.session_id) throw unauthorized('Session id is required in token payload');

		const data = await database(DB_TABLES.REFRESH_TOKENS)
			.where({ session_id: payload.session_id, user_id: payload.id })
			.first();

		if (data?.token == token) {
			return this.getTokens({ id: payload.id, session_id: payload.session_id });
		} else {
			throw unauthorized('Refresh token not exists or already used');
		}
	}

	async getTokens (payload) {
		const token = generateJWT(payload, jwtSecret, { expiresIn: JWT_LIFETIME });
		const refresh_token = generateJWT(payload, jwtRefreshSecret);
		
		await this.insertRefreshToken(refresh_token, payload.id, payload.session_id);
		
		return {
			token,
			refresh_token
		};
	}

	async logOut (token) {
		console.log(token, jwtSecret);
		
		const { session_id } = parseToken(token, jwtSecret);

		if (!session_id) throw unauthorized('Session id is required in token payload');

		await Promise.all([
			database(DB_TABLES.REFRESH_TOKENS).where({ session_id }).del(),
            database(DB_TABLES.BLOCKED_TOKENS).insert({ token })
        ])
	}
	
}

module.exports = new UsersController();