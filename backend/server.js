require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');

const app = express();
app.use(cors());
app.use(express.json());

// CONNECT TO MONGODB
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log(' MongoDB Connected'))
  .catch(err => console.log(' MongoDB Error:', err.message));

// PRODUCT MODEL 
const Product = mongoose.model('Product', new mongoose.Schema({
  name: String,
  category: String,
  supplier: String,
  buyingPrice: Number,
  sellingPrice: Number,
  stock: Number,
}, { timestamps: true }));

// GET ALL PRODUCTS
app.get('/api/products', async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.json(products);
});

// ADD PRODUCT
app.post('/api/products', async (req, res) => {
  const p = await Product.create(req.body);
  res.json(p);
});

// EDIT PRODUCT
app.put('/api/products/:id', async (req, res) => {
  const p = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true });
  res.json(p);
});

// DELETE PRODUCT
app.delete('/api/products/:id', async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ message: 'Deleted' });
});

app.get('/', (req, res) => res.send('School Box Backend is running!'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));