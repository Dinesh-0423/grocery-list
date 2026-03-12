import { useState, useEffect } from 'react';
import { Plus, Trash2, Check, ShoppingCart, Search, Circle, CheckCircle2, ShoppingBag, Mic } from 'lucide-react';
import './index.css';
import { groceryItems } from './data/groceryItems';

function App() {
  const [items, setItems] = useState(() => {
    const saved = localStorage.getItem('groceryList');
    return saved ? JSON.parse(saved) : [];
  });
  const [newItem, setNewItem] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [isListening, setIsListening] = useState(false);

  const [customItems, setCustomItems] = useState(() => {
    const saved = localStorage.getItem('customGroceryItems');
    return saved ? JSON.parse(saved) : [];
  });

  const [hiddenItems, setHiddenItems] = useState(() => {
    const saved = localStorage.getItem('hiddenGroceryItems');
    return saved ? JSON.parse(saved) : [];
  });

  const [showClearDialog, setShowClearDialog] = useState(false);
  const [showDuplicateDialog, setShowDuplicateDialog] = useState(false);

  useEffect(() => {
    localStorage.setItem('groceryList', JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem('customGroceryItems', JSON.stringify(customItems));
  }, [customItems]);

  useEffect(() => {
    localStorage.setItem('hiddenGroceryItems', JSON.stringify(hiddenItems));
  }, [hiddenItems]);

  const startListening = () => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = 'en-US'; // Default to English, could be tamil 'ta-IN' if user wants
      recognition.continuous = false;
      recognition.interimResults = false;

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        setNewItem(transcript);
      };

      recognition.start();
    } else {
      alert('Voice recognition is not supported in this browser.');
    }
  };

  const addItemFromInput = (e) => {
    e.preventDefault();
    if (!newItem.trim()) return;
    addItem(newItem.trim(), true); // Pass true to indicate it's a custom input
    setNewItem('');
  };

  const addItem = (text, isCustomInput = false) => {
    // Check for duplicates (case-insensitive)
    const isDuplicate = items.some(item => item.text.toLowerCase() === text.toLowerCase());

    if (isDuplicate) {
      setShowDuplicateDialog(true);
      return;
    }

    setItems(prevItems => [
      ...prevItems,
      { id: Date.now(), text: text, completed: false }
    ]);

    // If it's a custom input, check if we need to add it to "Available Items"
    if (isCustomInput) {
      // Check if it exists in standard grocery items
      const existsInStandard = groceryItems.some(category =>
        category.items.some(item =>
          item.name.toLowerCase() === text.toLowerCase() ||
          item.english.toLowerCase() === text.toLowerCase() ||
          `${item.name} - ${item.english}`.toLowerCase() === text.toLowerCase()
        )
      );

      // Check if already in custom items
      const existsInCustom = customItems.some(item =>
        item.name.toLowerCase() === text.toLowerCase()
      );

      if (!existsInStandard && !existsInCustom) {
        setCustomItems(prev => [...prev, { name: text, english: text }]); // Using text for both for now
      }
    }
  };

  const deleteAvailableItem = (e, item) => {
    e.stopPropagation(); // Prevent adding the item when deleting

    // Check if it's a custom item
    const isCustom = customItems.some(cItem => cItem.name === item.name);

    if (isCustom) {
      setCustomItems(prev => prev.filter(cItem => cItem.name !== item.name));
    } else {
      // It's a standard item, hide it
      setHiddenItems(prev => [...prev, item.name]);
    }
  };

  const toggleItem = (id) => {
    setItems(items.map(item =>
      item.id === id ? { ...item, completed: !item.completed } : item
    ));
  };

  const deleteItem = (id) => {
    setItems(items.filter(item => item.id !== id));
  };

  const confirmClear = () => {
    setItems([]);
    setShowClearDialog(false);
  };

  // Filter categories based on search term and hidden items
  const filteredCategories = [
    ...(customItems.length > 0 ? [{ category: "New Items (Custom)", items: customItems }] : []),
    ...groceryItems
  ].map(category => ({
    ...category,
    items: category.items.filter(item =>
      !hiddenItems.includes(item.name) && // Exclude hidden items
      (item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.english.toLowerCase().includes(searchTerm.toLowerCase()))
    )
  })).filter(category => category.items.length > 0);

  return (
    <div className="app-container">
      <header>
        <h1>
          <ShoppingCart style={{ display: 'inline', marginRight: '10px' }} />
          சபரி மளிகைப் பட்டியல்
        </h1>
      </header>

      <div className="main-content">
        {/* Left Column: Available Items */}
        <section className="column available-items">
          <h2>கிடைக்கும் பொருட்கள்</h2>
          <div className="search-bar">
            <Search size={18} className="search-icon" />
            <input
              type="text"
              placeholder="Search items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="categories-list">
            {filteredCategories.map((category, idx) => (
              <div key={idx} className="category-group">
                <h3>{category.category}</h3>
                <div className="items-grid">
                  {category.items.map((item, itemIdx) => (
                    <div key={itemIdx} className="item-chip-container" style={{ position: 'relative' }}>
                      <button
                        className="item-chip"
                        onClick={() => addItem(category.category === "New Items (Custom)" ? item.name : `${item.name} - ${item.english}`)}
                        style={{ paddingRight: '2.5rem' }} // Make room for delete button
                      >
                        <Plus size={14} />
                        <span>{item.name}</span>
                        <span className="english-name">{item.english !== item.name ? item.english : ''}</span>
                      </button>
                      <button
                        className="delete-available-btn"
                        onClick={(e) => deleteAvailableItem(e, item)}
                        title="Remove from available items"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {filteredCategories.length === 0 && (
              <p className="no-results">No items found matching "{searchTerm}"</p>
            )}
          </div>
        </section>

        {/* Right Column: My List */}
        <section className="column my-list">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--glass-border)', paddingBottom: '0.5rem', marginBottom: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <h2 style={{ borderBottom: 'none', marginBottom: 0, paddingBottom: 0 }}>My List</h2>
              {items.length > 0 && (
                <div style={{ display: 'flex', gap: '10px', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} title="Total items">
                    <ShoppingBag size={14} color="var(--accent)" />
                    <span> {items.length}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} title="Pending items">
                    <Circle size={14} />
                    <span> {items.filter(i => !i.completed).length}</span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }} title="Completed items">
                    <CheckCircle2 size={14} color="var(--success)" />
                    <span> {items.filter(i => i.completed).length}</span>
                  </div>
                </div>
              )}
            </div>
            {items.length > 0 && (
              <button
                onClick={() => setShowClearDialog(true)}
                className="clear-btn"
                style={{
                  background: 'white',
                  border: '1px solid var(--danger)',
                  color: 'var(--danger)',
                  padding: '4px 8px',
                  borderRadius: '6px',
                  cursor: 'pointer',
                  fontSize: '0.8rem',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '4px'
                }}
              >
                <Trash2 size={14} /> நீக்கு
              </button>
            )}
          </div>
          <form onSubmit={addItemFromInput} className="input-group">
            <div style={{ position: 'relative', flex: 1 }}>
              <input
                type="text"
                className="input-field"
                placeholder="பொருள் சேர்க்கவும்..."
                value={newItem}
                onChange={(e) => setNewItem(e.target.value)}
                style={{ width: '100%', paddingRight: '40px' }}
              />
              <button
                type="button"
                onClick={startListening}
                style={{
                  position: 'absolute',
                  right: '8px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  color: isListening ? 'var(--danger)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                  padding: '4px',
                  borderRadius: '50%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}
                className={isListening ? 'listening-pulse' : ''}
              >
                <Mic size={18} />
              </button>
            </div>
            <button type="submit" className="add-btn">
              <Plus size={24} />
            </button>
          </form>

          {items.length === 0 ? (
            <div className="empty-state">
              உங்கள் பட்டியல் காலியாக உள்ளது. பொருட்களைச் சேர்க்கவும் அல்லது மேலே தட்டச்சு செய்யவும்!
            </div>
          ) : (
            <ul className="grocery-list">
              {items.map(item => (
                <li key={item.id} className="grocery-item">
                  <div className="item-content" onClick={() => toggleItem(item.id)}>
                    <div className={`checkbox ${item.completed ? 'checked' : ''}`}>
                      {item.completed && <Check size={14} color="white" strokeWidth={3} />}
                    </div>
                    <span className={`item-text ${item.completed ? 'completed' : ''}`}>
                      {item.text}
                    </span>
                  </div>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="delete-btn"
                    aria-label="Delete item"
                  >
                    <Trash2 size={18} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {showClearDialog && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ color: 'var(--danger)' }}>பட்டியலை அழிக்கவா?</h3>
            <p>இது உங்கள் பட்டியலிலிருந்து அனைத்து பொருட்களையும் நீக்கிவிடும். இந்தச் செயலை மாற்ற முடியாது.</p>
            <div className="modal-actions">
              <button onClick={() => setShowClearDialog(false)} className="modal-btn cancel" style={{ background: 'var(--text-primary)', color: '#1f2a40' }}>
                ரத்து செய்
              </button>
              <button onClick={confirmClear} className="modal-btn confirm" style={{ background: 'var(--danger)', color: 'white' }}>
                ஆம், அனைத்தையும் அழி
              </button>
            </div>
          </div>
        </div>
      )}

      {showDuplicateDialog && (
        <div className="modal-overlay">
          <div className="modal-content">
            <h3 style={{ color: 'var(--accent)' }}>பொருள் ஏற்கனவே உள்ளது!</h3>
            <p>இந்த பொருள் ஏற்கனவே உங்கள் மளிகைப் பட்டியலில் உள்ளது.</p>
            <div className="modal-actions">
              <button onClick={() => setShowDuplicateDialog(false)} className="modal-btn cancel" style={{ background: 'var(--text-primary)', color: '#1f2a40' }}>
                சரி
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
