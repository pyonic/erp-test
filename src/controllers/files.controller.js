const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');

require('dotenv').config();

const { DB_TABLES, UPLOADS_FOLDER } = require('../constants');
const { database } = require('../database');
const { notFound, methodNotAllowed } = require('@hapi/boom');

class FileController {

	constructor(table) {
		this.tag = 'FILES_CONTROLLER';
		this.filesTable = table || DB_TABLES.FILES;
	}

	async insertFile (data) {
		const { filename, originalname, size, mimetype } = data.file;
		const { id: user_id } = data.user;

		const fileData = {
			id: crypto.randomUUID(),
			filename,
			originalname,
			size,
			mimetype,
			extension: this.getFileExtension(filename),
			user_id
		};

		await database(this.filesTable).insert(fileData);

		return fileData;
	}

	async updateFile (data) {
		const { filename, originalname, size, mimetype } = data.file;
		const { file_id } = data;
		const { id: user_id } = data.user;

		const file = await this.getById(file_id);

		if (!file) throw notFound('File not exists');
		else if (file.user_id !== user_id) throw methodNotAllowed('User can not update this file.');

		const filepath = path.resolve(`${UPLOADS_FOLDER}/${file.filename}`);

		const extension = this.getFileExtension(filename);

		const fileData = { filename, originalname, size, mimetype, extension };

		await database(this.filesTable).where({ id: file_id }).update(fileData);

		// Remove old file
		await this.unlinkFile(filepath);

		return fileData;
	}

	async getFiles(data) {
		const { list_size = 10, page = 1, user } = data;
		const skip = list_size * (page - 1);
		const files = await database(this.filesTable).where({ user_id: user.id }).offset(skip).limit(list_size);
		return { files, list_size, page, amount: files.length };
	}

	async unlinkFile (filepath) {
		try {
			await fs.promises.access(filepath, fs.constants.R_OK);
			await fs.promises.unlink(filepath);
		} catch (error) {
			console.log(`[${this.tag}] File ${filepath} is not exists or already removed.`, error);
		}
	}

	async deleteFile(data) {
		const { id } = data;

		const filepath = await this.getFilePath(data);
		
		const fileOperations = [
			database(this.filesTable).where({ id }).first().del(),
			this.unlinkFile(filepath)
		];

		await Promise.all(fileOperations);

		return null;
	}

	async getFilePath (data) {
		const { id, user_id } = data;

		const file = await this.getById(id);

		if (!file) throw notFound('File not exists');
		if (file.user_id !== user_id) throw methodNotAllowed('Access denied for removal');

		return path.resolve(`${UPLOADS_FOLDER}/${file.filename}`);
	}

	async getById(id) {
		return database(this.filesTable).where({ id }).first();
	}

	getFileExtension (filename) {
		const fileExtension = filename.split('.').pop();
		return fileExtension;
	}
}

const fileController = new FileController();

module.exports = {
	fileController
}