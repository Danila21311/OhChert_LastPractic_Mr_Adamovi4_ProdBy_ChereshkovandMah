const express = require('express');
const path = require('path');
const multer = require('multer');
const fs = require('fs');

const app = express();
const PORT = 3000;

// Настройка EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Статические файлы
app.use(express.static('public'));

// Парсинг формы
app.use(express.urlencoded({ extended: true }));

// Директория для загрузки аватаров
const uploadDir = path.join(__dirname, 'public', 'uploads');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer: настройка загрузки файлов
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'public/uploads/');
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    cb(null, `avatar-${Date.now()}${ext}`);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // макс. 5MB
  fileFilter: (req, file, cb) => {
    const mimeTypes = /jpeg|jpg|png|gif/;
    const extname = mimeTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = mimeTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Только изображения!'));
    }
  }
});

// Фейковый "пользователь" (в реальном проекте — из БД)
let user = {
  name: 'Иван Иванов',
  email: 'ivan@example.com',
  avatar: 'default-avatar.png' // дефолтное изображение
};

// Главная страница профиля
app.get('/', (req, res) => {
  res.render('profile', { user });
});

// Форма редактирования
app.get('/edit', (req, res) => {
  res.render('edit-profile', { user });
});

// Обработка обновления профиля
app.post('/update', upload.single('avatar'), (req, res) => {
  const { name, email } = req.body;

  // Обновляем имя и email
  user.name = name || user.name;
  user.email = email || user.email;

  // Если загружен новый аватар — меняем путь
  if (req.file) {
    // Удаляем старый аватар (если не дефолтный)
    if (user.avatar !== 'default-avatar.png') {
      const oldPath = path.join(__dirname, 'public', 'uploads', user.avatar);
      if (fs.existsSync(oldPath)) fs.unlinkSync(oldPath);
    }
    user.avatar = req.file.filename;
  }

  res.redirect('/');
});

// Обработка ошибок multer
app.use((err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    res.status(400).send('Ошибка загрузки файла.');
  } else if (err) {
    res.status(400).send(err.message);
  } else {
    next();
  }
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на http://localhost:${PORT}`);
});