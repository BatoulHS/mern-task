import { useState, useEffect } from 'react';
import axios from 'axios';
import './App.css';

// Define base URLs
const API_URL = 'http://localhost:3000/api/items';
const CATEGORY_URL = 'http://localhost:3000/api/categories';

function App() {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]); // NEW: Store categories
  const [formData, setFormData] = useState({ 
    name: '', 
    description: '', 
    mobileNumber: '', 
    category: '' // NEW: Add category to form data
  });
  const [editingId, setEditingId] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchItems();
    fetchCategories(); // NEW: Fetch categories on load
  }, []);

  const fetchItems = async () => {
    try {
      const response = await axios.get(API_URL);
      setItems(response.data);
    } catch (err) {
      console.error("Error fetching items", err);
    }
  };

  // NEW: Function to get categories
  const fetchCategories = async () => {
    try {
      const response = await axios.get(CATEGORY_URL);
      setCategories(response.data);
    } catch (err) {
      console.error("Error fetching categories", err);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData({ ...formData, [name]: value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    try {
      // Create a copy of formData
      const dataToSubmit = { ...formData };
      
      // If category is an empty string, set it to undefined so Mongoose ignores it
      if (dataToSubmit.category === '') {
        dataToSubmit.category = undefined;
      }

      if (editingId) {
        await axios.put(`${API_URL}/${editingId}`, formData);
        setEditingId(null);
      } else {
        await axios.post(API_URL, formData);
      }
      
      // Clear form (including category)
      setFormData({ name: '', description: '', mobileNumber: '', category: '' });
      fetchItems();
    } catch (err) {
      if (err.response && err.response.data) {
        setError(err.response.data.message || err.response.data.details);
      } else {
        setError('Something went wrong');
      }
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this item?")) {
      try {
        await axios.delete(`${API_URL}/${id}`);
        fetchItems();
      } catch (err) {
        console.error(err);
      }
    }
  };

  const handleEditClick = (item) => {
    setEditingId(item._id);
    setFormData({ 
      name: item.name, 
      description: item.description, 
      mobileNumber: item.mobileNumber || '',
      // If the item has a category, use its _id. Otherwise, empty string.
      category: item.category ? item.category._id : '' 
    });
  };

  return (
    <div style={{ padding: '20px', fontFamily: 'Arial', maxWidth: '800px', margin: '0 auto' }}>
      <h1>Item Management</h1>

      <div style={{ border: '1px solid #ccc', padding: '15px', marginBottom: '20px' }}>
        <h3>{editingId ? 'Edit Item' : 'Add New Item'}</h3>
        
        {error && <p style={{ color: 'red', fontWeight: 'bold' }}>{error}</p>}

        <form onSubmit={handleSubmit}>
          <div style={{ marginBottom: '10px' }}>
            <label>Name:</label><br />
            <input type="text" name="name" value={formData.name} onChange={handleInputChange} required />
          </div>
          <div style={{ marginBottom: '10px' }}>
            <label>Description:</label><br />
            <input type="text" name="description" value={formData.description} onChange={handleInputChange} />
          </div>
          <div style={{ marginBottom: '10px' }}>
            <label>Mobile Number (Optional):</label><br />
            <input type="text" name="mobileNumber" value={formData.mobileNumber} onChange={handleInputChange} />
          </div>

          {/* NEW: Category Dropdown */}
          <div style={{ marginBottom: '10px' }}>
            <label>Category:</label><br />
            <select name="category" value={formData.category} onChange={handleInputChange}>
              <option value="">-- Select a Category --</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>{cat.name}</option>
              ))}
            </select>
          </div>
          
          <button type="submit">{editingId ? 'Update Item' : 'Add Item'}</button>
          {editingId && (
            <button type="button" onClick={() => { 
              setEditingId(null); 
              setFormData({ name: '', description: '', mobileNumber: '', category: '' }); 
            }} style={{ marginLeft: '10px' }}>
              Cancel
            </button>
          )}
        </form>
      </div>

      {/* TABLE SECTION */}
      <h3>All Items</h3>
      <table border="1" cellPadding="10" style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
        <thead>
          <tr>
            <th>Name</th>
            <th>Description</th>
            {/* NEW: Category Header */}
            <th>Category</th> 
            <th>Mobile Details</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {items.length === 0 ? (
            <tr><td colSpan="5">No items found.</td></tr> // Changed colSpan from 4 to 5
          ) : (
            items.map((item) => (
              <tr key={item._id}>
                <td>{item.name}</td>
                <td>{item.description}</td>
                {/* NEW: Category Data (Checks if populated) */}
                <td>{item.category ? item.category.name : <span style={{ color: '#888' }}>None</span>}</td>
                <td>
                  {item.mobileNumber ? (
                    <div>
                      <strong>{item.mobileNumber}</strong><br />
                      <small>
                        {item.mobileDetails?.countryName} ({item.mobileDetails?.dialingCode}) - {item.mobileDetails?.operatorName}
                      </small>
                    </div>
                  ) : (
                    <span style={{ color: '#888' }}>No number</span>
                  )}
                </td>
                <td>
                  <button onClick={() => handleEditClick(item)}>Edit</button>
                  <button onClick={() => handleDelete(item._id)} style={{ marginLeft: '10px', color: 'red' }}>Delete</button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}

export default App;