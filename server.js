const express = require('express');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const app = express();
const port = 3000;

app.use(express.json());

const dbPath = path.join(__dirname, 'database.json');

const readDB = () => {
  const data = fs.readFileSync(dbPath, 'utf8');
  return JSON.parse(data);
};

const writeDB = (data) => {
  fs.writeFileSync(dbPath, JSON.stringify(data, null, 2), 'utf8');
};

app.post('/todoList/create', (req, res) => {
  try {
    const dtoIn = req.body;

    if (!dtoIn.name || typeof dtoIn.name !== 'string') {
      return res.status(400).json({ 
        error: 'invalidDtoIn', 
        message: 'Attribute "name" is required and must be a string.' 
      });
    }

    const db = readDB();
    
    const newTodoList = {
      id: crypto.randomUUID(),
      name: dtoIn.name,
      sys: {
        rev: 1
      }
    };

    db.todoLists.push(newTodoList);
    writeDB(db);

    res.status(201).json(newTodoList);

  } catch (error) {
    res.status(500).json({ error: 'serverError', message: 'Internal server error.' });
  }
});

app.get('/todoList/get', (req, res) => {
  try {
    const id = req.query.id; 

    if (!id) {
      return res.status(400).json({ error: 'invalidDtoIn', message: 'ID is required.' });
    }

    const db = readDB();
    const todoList = db.todoLists.find(list => list.id === id);

    if (!todoList) {
      return res.status(404).json({ error: 'notFound', message: 'List not found.' });
    }

    res.status(200).json(todoList);

  } catch (error) {
    res.status(500).json({ error: 'serverError', message: 'Internal server error.' });
  }
});

app.post('/todoList/delete', (req, res) => {
  try {
    const dtoIn = req.body;

    if (!dtoIn.id) {
      return res.status(400).json({ error: 'invalidDtoIn', message: 'ID is required.' });
    }

    const db = readDB();
    const originalCount = db.todoLists.length;
    
    db.todoLists = db.todoLists.filter(list => list.id !== dtoIn.id);

    if (db.todoLists.length === originalCount) {
      return res.status(404).json({ error: 'notFound', message: 'List not found.' });
    }

    writeDB(db);
    res.status(200).json({ message: 'Successfully deleted.' });

  } catch (error) {
    res.status(500).json({ error: 'serverError', message: 'Internal server error.' });
  }
});

app.post('/task/create', (req, res) => {
  try {
    const dtoIn = req.body;
    
    if (!dtoIn.text || !dtoIn.todoListId) {
      return res.status(400).json({ error: 'invalidDtoIn', message: 'Text and todoListId are required.' });
    }

    const db = readDB();
    
    const listExists = db.todoLists.some(l => l.id === dtoIn.todoListId);
    if (!listExists) {
      return res.status(404).json({ error: 'notFound', message: 'Target list not found.' });
    }

    const newTask = {
      id: crypto.randomUUID(),
      todoListId: dtoIn.todoListId,
      text: dtoIn.text,
      completed: false,
      sys: { rev: 1 }
    };

    db.tasks.push(newTask);
    writeDB(db);

    res.status(201).json(newTask);
  } catch (error) {
    res.status(500).json({ error: 'serverError' });
  }
});

app.get('/task/listByTodoList', (req, res) => {
  try {
    const todoListId = req.query.todoListId;
    if (!todoListId) return res.status(400).json({ error: 'invalidDtoIn' });

    const db = readDB();
    const listTasks = db.tasks.filter(t => t.todoListId === todoListId);

    res.status(200).json({ itemList: listTasks });
  } catch (error) {
    res.status(500).json({ error: 'serverError' });
  }
});

app.listen(port, () => {
  console.log(`Server listening at http://localhost:${port}`);
});