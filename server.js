const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
require('dotenv').config();

const app = express();
const PORT = 3000;

const uri = process.env.MONGO_URI;
const client = new MongoClient(uri);

let itemsCollection;

async function connectDB() {
  await client.connect();
  const db = client.db('resourceApiDB');
  itemsCollection = db.collection('items');
  console.log('Connected to MongoDB');
}

app.use(express.json());

app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(timestamp + ' ' + req.method + ' ' + req.url);
  next();
});

app.get('/api/items', async (req, res) => {
  const items = await itemsCollection.find({}).toArray();
  res.json(items);
});

app.get('/api/items/:id', async (req, res) => {
  const id = req.params.id;

  if (!ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Item not found' });
  }

  const item = await itemsCollection.findOne({ _id: new ObjectId(id) });

  if (!item) {
    return res.status(404).json({ error: 'Item not found' });
  }

  res.json(item);
});

app.post('/api/items', async (req, res) => {
  const { title, description, completed } = req.body;

  if (!title) {
    return res.status(400).json({ error: 'title is required' });
  }

  const newItem = {
    title,
    description: description || '',
    completed: completed || false,
    createdAt: new Date()
  };

  const result = await itemsCollection.insertOne(newItem);
  const savedItem = await itemsCollection.findOne({ _id: result.insertedId });

  res.status(201).json(savedItem);
});

app.put('/api/items/:id', async (req, res) => {
  const id = req.params.id;

  if (!ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Item not found' });
  }

  const result = await itemsCollection.updateOne(
    { _id: new ObjectId(id) },
    { $set: req.body }
  );

  if (result.matchedCount === 0) {
    return res.status(404).json({ error: 'Item not found' });
  }

  const updatedItem = await itemsCollection.findOne({ _id: new ObjectId(id) });
  res.json(updatedItem);
});

app.delete('/api/items/:id', async (req, res) => {
  const id = req.params.id;

  if (!ObjectId.isValid(id)) {
    return res.status(404).json({ error: 'Item not found' });
  }

  const result = await itemsCollection.deleteOne({ _id: new ObjectId(id) });

  if (result.deletedCount === 0) {
    return res.status(404).json({ error: 'Item not found' });
  }

  res.json({ message: 'deleted' });
});

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log('Server running on port ' + PORT);
  });
});
