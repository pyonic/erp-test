const router = require('express-promise-router')();
const { badRequest, notFound } = require('@hapi/boom');

const userController = require('../controllers/users.controller');
const { UserSchema } = require('../constants/schemas');
const { auth_middleware } = require('../utils/auth.middleware');

router.post('/signin', async (req, res) => {
	const { _value, error } = UserSchema.validate(req.body);

	if (error) throw badRequest(error.message);

	const data = await userController.signIn(req.body);

	return res.send(data);
});

router.post('/signup', async (req, res) => {
	try {
		const { _value, error } = UserSchema.validate(req.body);

		if (error) throw badRequest(error.message);

		const data = await userController.signUp(req.body);
		
		return res.send(data);
	} catch (err) {
		if (err.isBoom) throw err;
		console.log(err);
		return res.status(500).send({ error: 'Internal Server Error' });
	}
});

router.post('/signin/new_token', async (req, res) => {
	try {
		const refresh_token = req.body.refresh_token || req.headers['refresh_token'];

		if (!refresh_token) throw badRequest('Refresh token not provided');

		const tokens = await userController.refreshToken(refresh_token);
		
		return res.send(tokens);
	} catch (err) {
		if (err.isBoom) throw err;
		console.log(err);
		return res.status(500).send({ error: 'Internal Server Error' });
	}
});

router.get('/info', auth_middleware, async (req, res) => {
	try {
		const user = await userController.getById(req.user.id);

		if (!user) throw notFound("User is not found");
		
		delete user.password;
		
		return res.send({ data: user });
	} catch (err) {
		if (err.isBoom) throw err;
		console.log(err);
		return res.status(500).send({ error: 'Internal Server Error' });
	}
});

router.get('/logout', auth_middleware, async (req, res) => {
	try {
		await userController.logOut(req.token);
		return res.status(204).send();
	} catch (err) {
		if (err.isBoom) throw err;
		console.log(err);
		return res.status(500).send({ error: 'Internal Server Error' });
	}
});


module.exports = router;