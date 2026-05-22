const router = require('express-promise-router')();
const multer = require('multer');
const path = require('node:path');

const { UPLOADS_FOLDER } = require('../constants');
const { notFound, methodNotAllowed } = require('@hapi/boom');
const { fileController } = require('../controllers/files.controller');

const storage = multer.diskStorage({
	destination: function (req, file, cb) {
		cb(null, path.resolve(UPLOADS_FOLDER));
	},
	filename: function (req, file, cb) {
		const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9) + '_';
		cb(null, uniqueSuffix+file.originalname);
	}
});
const upload = multer({ storage });

router.post('/upload', upload.single('file'), async (req, res) => {
	const file = await fileController.insertFile({ file: req.file, user: req.user });
	return res.send({ file });
});

router.get('/list', async (req, res) => {
	const { list_size, page } = req.query;
	const data = await fileController.getFiles({ list_size, page, user: req.user });
	return res.send(data);
});

router.delete('/delete/:id', async (req, res) => {
	const { id } = req.params;
	await fileController.deleteFile({ id, user_id: req.user.id });
	return res.status(204).send();
});

router.get('/:id', async (req, res) => {
	const { id } = req.params;
	const file = await fileController.getById(id);
	
	if (!file) throw notFound('File not exists');
	if (file.user_id !== req.user.id) throw methodNotAllowed('Access denied for removal');

	return res.send({ data: file });
});

router.get('/download/:id', async (req, res) => {
	const { id } = req.params;
	const file = await fileController.getById(id);

	if (!file) throw notFound('File not exists');
	if (file.user_id !== req.user.id) throw methodNotAllowed('Access denied for removal');

	const filePath = path.resolve(`${UPLOADS_FOLDER}/${file.filename}`);
	return res.download(filePath, file.originalname);
});

router.put('/update/:id', upload.single('file'), async (req, res) => {
	const file = await fileController.updateFile({ file_id: req.params.id, file: req.file, user: req.user });
	return res.send({ file });
});

module.exports = router;