const express = require('express');
const router = express.Router();
const pool = require('../db');
const { requireAuth } = require('../middleware/auth');

// GET /notes — список нотаток поточного користувача
router.get('/', requireAuth, async (req, res) => {
  try {
    const result = await pool.query(
      'SELECT * FROM notes WHERE user_id = $1 ORDER BY created_at DESC',
      [req.session.userId]
    );

    res.render('notes/index', {
      title: 'Мої нотатки',
      notes: result.rows
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Помилка при завантаженні нотаток');
  }
});

// GET /notes/new — форма створення
router.get('/new', requireAuth, (req, res) => {
  res.render('notes/new', {
    title: 'Нова нотатка',
    error: null
  });
});

// POST /notes — зберегти нову нотатку
router.post('/', requireAuth, async (req, res) => {
  const { title, content } = req.body;

  if (!title || !content) {
    return res.render('notes/new', {
      title: 'Нова нотатка',
      error: 'Заповніть усі поля'
    });
  }

  try {
    await pool.query(
      'INSERT INTO notes (user_id, title, content) VALUES ($1, $2, $3)',
      [req.session.userId, title, content]
    );

    res.redirect('/notes');
  } catch (error) {
    console.error(error);
    res.status(500).send('Помилка при створенні нотатки');
  }
});

// GET /notes/:id/edit — форма редагування
router.get('/:id/edit', requireAuth, async (req, res) => {
  const noteId = req.params.id;

  try {
    const result = await pool.query(
      'SELECT * FROM notes WHERE id = $1 AND user_id = $2',
      [noteId, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('Нотатку не знайдено');
    }

    res.render('notes/edit', {
      title: 'Редагувати нотатку',
      note: result.rows[0],
      error: null
    });
  } catch (error) {
    console.error(error);
    res.status(500).send('Помилка при відкритті нотатки');
  }
});

// POST /notes/:id — зберегти зміни
router.post('/:id', requireAuth, async (req, res) => {
  const noteId = req.params.id;
  const { title, content } = req.body;

  if (!title || !content) {
    return res.render('notes/edit', {
      title: 'Редагувати нотатку',
      note: { id: noteId, title, content },
      error: 'Заповніть усі поля'
    });
  }

  try {
    const result = await pool.query(
      `UPDATE notes
       SET title = $1, content = $2, updated_at = NOW()
       WHERE id = $3 AND user_id = $4
       RETURNING *`,
      [title, content, noteId, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('Нотатку не знайдено');
    }

    res.redirect('/notes');
  } catch (error) {
    console.error(error);
    res.status(500).send('Помилка при оновленні нотатки');
  }
});

// POST /notes/:id/delete — видалити нотатку
router.post('/:id/delete', requireAuth, async (req, res) => {
  const noteId = req.params.id;

  try {
    const result = await pool.query(
      'DELETE FROM notes WHERE id = $1 AND user_id = $2 RETURNING *',
      [noteId, req.session.userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).send('Нотатку не знайдено');
    }

    res.redirect('/notes');
  } catch (error) {
    console.error(error);
    res.status(500).send('Помилка при видаленні нотатки');
  }
});

module.exports = router;