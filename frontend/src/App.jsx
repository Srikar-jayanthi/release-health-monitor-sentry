import React, { useState, useEffect } from 'react';
import * as Sentry from '@sentry/react';

function App() {
  const [notes, setNotes] = useState([]);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState(null);
  const [loading, setLoading] = useState(false);

  // Sentry release info from build env
  const releaseVersion = import.meta.env.VITE_SENTRY_RELEASE || 'release-health-monitor-frontend@1.1.1';

  // Fetch all notes
  const fetchNotes = async () => {
    try {
      setLoading(true);
      const response = await fetch('/api/items');
      if (!response.ok) {
        throw new Error('Failed to fetch notes from backend');
      }
      const data = await response.json();
      setNotes(data);
    } catch (err) {
      showToast(err.message, 'error');
      Sentry.captureException(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const showToast = (text, type = 'info') => {
    setMessage({ text, type });
    setTimeout(() => setMessage(null), 4000);
  };

  // Create or Update Note
  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim()) {
      showToast('Title is required!', 'error');
      return;
    }

    try {
      const url = editingId ? `/api/items/${editingId}` : '/api/items';
      const method = editingId ? 'PUT' : 'POST';
      const body = JSON.stringify({ title, content });

      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body
      });

      if (!response.ok) {
        throw new Error(`Failed to ${editingId ? 'update' : 'create'} note`);
      }

      const updatedNote = await response.json();
      
      if (editingId) {
        setNotes(notes.map(n => n.id === editingId ? updatedNote : n));
        showToast('Note updated successfully!', 'success');
      } else {
        setNotes([...notes, updatedNote]);
        showToast('Note created successfully!', 'success');
      }

      // Reset form
      setTitle('');
      setContent('');
      setEditingId(null);
    } catch (err) {
      showToast(err.message, 'error');
      Sentry.captureException(err);
    }
  };

  // Delete Note
  const handleDelete = async (id) => {
    try {
      const response = await fetch(`/api/items/${id}`, { method: 'DELETE' });
      if (!response.ok) {
        throw new Error('Failed to delete note');
      }
      setNotes(notes.filter(n => n.id !== id));
      showToast('Note deleted successfully!', 'success');
      if (editingId === id) {
        setTitle('');
        setContent('');
        setEditingId(null);
      }
    } catch (err) {
      showToast(err.message, 'error');
      Sentry.captureException(err);
    }
  };

  // Load Note for editing
  const handleEdit = (note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setContent(note.content);
    showToast('Editing note...', 'info');
  };

  // Trigger frontend unhandled exception (v1.0.0, v1.1.0)
  const triggerUnhandledException = () => {
    if (releaseVersion.includes('1.1.1')) {
      showToast('Error simulated: The unhandled exception bug is fixed in v1.1.1!', 'success');
      return;
    }
    // Will crash the React render cycle or event handler (captured by Sentry)
    throw new Error('Intentional Unhandled Exception!');
  };

  // Trigger backend unhandled async rejection (v1.0.0)
  const triggerBackendAsyncRejection = async () => {
    try {
      showToast('Triggering backend async rejection...', 'info');
      const response = await fetch('/api/error/unhandled-async');
      if (!response.ok) {
        showToast('Backend rejection triggered. Check Sentry Issues!', 'warning');
      }
    } catch (err) {
      showToast('Error calling backend error route', 'error');
      Sentry.captureException(err);
    }
  };

  // Trigger frontend handled exception (v1.1.0, v1.1.1)
  const triggerHandledException = () => {
    try {
      throw new Error('Intentional Handled Exception!');
    } catch (err) {
      Sentry.captureException(err);
      showToast('Handled exception captured and sent to Sentry!', 'success');
    }
  };

  return (
    <div className="app-container">
      <header>
        <div className="brand">
          <div className="brand-logo">N</div>
          <div className="brand-title">
            <h1>Release Health Monitor</h1>
          </div>
        </div>
        <div className="release-badge">
          <span className="release-dot"></span>
          Active Release: {releaseVersion}
        </div>
      </header>

      {message && (
        <div className={`alert-message alert-${message.type}`}>
          {message.type === 'success' && '✓'}
          {message.type === 'error' && '✗'}
          {message.type === 'warning' && '⚠'}
          {message.type === 'info' && 'ℹ'}
          {message.text}
        </div>
      )}

      <main className="main-grid">
        <div className="control-panel">
          {/* Note Form Card */}
          <div className="card">
            <div className="card-title">
              {editingId ? 'Edit Note' : 'Create Note'}
            </div>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label className="form-label">Title</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="Note Title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Content</label>
                <textarea
                  className="form-textarea"
                  placeholder="Note Content..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                />
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="btn btn-primary">
                  {editingId ? 'Update Note' : 'Add Note'}
                </button>
                {editingId && (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => {
                      setEditingId(null);
                      setTitle('');
                      setContent('');
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>

          {/* Sentry Error Simulation Card */}
          <div className="card">
            <div className="card-title">Sentry Error Simulator</div>
            <div className="actions-list">
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '0.5rem' }}>
                Generate errors to check Sentry integration and release tracking.
              </p>

              {/* Unhandled Exception Button: Crashing in v1.0.0 and v1.1.0, fixed in v1.1.1 */}
              <button
                type="button"
                className={`btn ${releaseVersion.includes('1.1.1') ? 'btn-secondary' : 'btn-danger'}`}
                onClick={triggerUnhandledException}
              >
                {releaseVersion.includes('1.1.1') 
                  ? 'Unhandled Error (Fixed in 1.1.1)' 
                  : 'Trigger Unhandled Exception (v1.0.0)'}
              </button>

              {/* Backend Async Rejection: Should be triggered in v1.0.0 */}
              {!releaseVersion.includes('1.1.1') && !releaseVersion.includes('1.1.0') && (
                <button
                  type="button"
                  className="btn btn-danger"
                  onClick={triggerBackendAsyncRejection}
                >
                  Trigger Backend Async Rejection (v1.0.0)
                </button>
              )}

              {/* Handled Exception: Handled in v1.1.0 */}
              {(releaseVersion.includes('1.1.0') || releaseVersion.includes('1.1.1')) && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={triggerHandledException}
                >
                  Trigger Handled Exception (v1.1.0+)
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Notes Grid Section */}
        <div className="notes-section">
          <div className="notes-header">
            <h2>My Notes</h2>
            <div className="notes-count">
              {notes.length} {notes.length === 1 ? 'Note' : 'Notes'}
            </div>
          </div>

          {loading ? (
            <div style={{ textAlign: 'center', padding: '2rem' }}>Loading notes...</div>
          ) : notes.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📝</div>
              <h3>No notes yet</h3>
              <p>Create your first note using the form on the left.</p>
            </div>
          ) : (
            <div className="notes-grid">
              {notes.map((note) => (
                <div key={note.id} className="note-card">
                  <div>
                    <h3 className="note-title">{note.title}</h3>
                    <p className="note-content">{note.content}</p>
                  </div>
                  <div className="note-footer">
                    <button
                      className="btn btn-secondary btn-icon-only"
                      onClick={() => handleEdit(note)}
                      title="Edit Note"
                    >
                      ✏️
                    </button>
                    <button
                      className="btn btn-danger btn-icon-only"
                      onClick={() => handleDelete(note.id)}
                      title="Delete Note"
                    >
                      🗑️
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default App;
