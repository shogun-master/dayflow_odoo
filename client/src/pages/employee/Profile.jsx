import { useState, useEffect } from "react";
import { useAuth } from "../../context/AuthContext";
import * as userService from "../../services/userService";

const profileStyles = `
  .profile-page {
    display: flex;
    flex-direction: column;
    gap: 24px;
    max-width: 900px;
    color: #0f172a;
    font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
  }

  .profile-card {
    background: #ffffff;
    border: 1px solid #e2e8f0;
    border-radius: 18px;
    padding: 24px;
    box-shadow: 0 10px 25px rgba(15, 23, 42, 0.04);
  }

  .profile-header {
    display: flex;
    align-items: center;
    gap: 20px;
    padding-bottom: 20px;
    border-bottom: 1px solid #f1f5f9;
    margin-bottom: 24px;
  }

  .profile-avatar {
    width: 72px;
    height: 72px;
    border-radius: 50%;
    background: linear-gradient(135deg, #2563eb, #3b82f6);
    color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.8rem;
    font-weight: 800;
    object-fit: cover;
  }

  .profile-identity {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .profile-name {
    margin: 0;
    font-size: 1.5rem;
    font-weight: 800;
    color: #0f172a;
  }

  .profile-email {
    margin: 0;
    color: #64748b;
    font-size: 0.95rem;
  }

  .role-badge {
    display: inline-block;
    padding: 4px 10px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.03em;
    background: #eff6ff;
    color: #1d4ed8;
    margin-top: 4px;
    width: fit-content;
  }

  .section-title {
    margin: 0 0 16px;
    font-size: 1.1rem;
    font-weight: 700;
    color: #1e293b;
  }

  .readonly-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
    margin-bottom: 28px;
  }

  .readonly-item {
    background: #f8fafc;
    border: 1px solid #f1f5f9;
    border-radius: 12px;
    padding: 14px 16px;
  }

  .readonly-label {
    display: block;
    font-size: 0.75rem;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    color: #64748b;
    margin-bottom: 4px;
  }

  .readonly-value {
    margin: 0;
    font-weight: 600;
    font-size: 0.95rem;
    color: #0f172a;
  }

  .form-grid {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .form-group label {
    font-size: 0.88rem;
    font-weight: 700;
    color: #334155;
  }

  .form-group input,
  .form-group textarea {
    width: 100%;
    padding: 11px 14px;
    border: 1px solid #cbd5e1;
    border-radius: 10px;
    font-size: 0.95rem;
    color: #0f172a;
    background: #ffffff;
    outline: none;
    transition: border-color 0.2s ease;
  }

  .form-group input:focus,
  .form-group textarea:focus {
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.12);
  }

  .submit-btn {
    align-self: flex-start;
    padding: 12px 24px;
    background: #2563eb;
    color: #ffffff;
    border: none;
    border-radius: 10px;
    font-weight: 700;
    font-size: 0.95rem;
    cursor: pointer;
    transition: background 0.2s ease;
  }

  .submit-btn:hover:not(:disabled) {
    background: #1d4ed8;
  }

  .submit-btn:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  .alert-success {
    padding: 12px 16px;
    background: #f0fdf4;
    border: 1px solid #bbf7d0;
    border-radius: 10px;
    color: #15803d;
    font-weight: 600;
    font-size: 0.9rem;
  }

  .alert-error {
    padding: 12px 16px;
    background: #fef2f2;
    border: 1px solid #fecaca;
    border-radius: 10px;
    color: #b91c1c;
    font-weight: 600;
    font-size: 0.9rem;
  }
`;

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState(user);
  const [formData, setFormData] = useState({
    phone: "",
    address: "",
    profilePictureUrl: "",
  });
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    let isMounted = true;
    (async () => {
      try {
        const freshData = await userService.getCurrentUser();
        if (isMounted) {
          setProfile(freshData);
          setFormData({
            phone: freshData.phone || "",
            address: freshData.address || "",
            profilePictureUrl: freshData.profilePictureUrl || "",
          });
        }
      } catch {
        if (isMounted && user) {
          setProfile(user);
          setFormData({
            phone: user.phone || "",
            address: user.address || "",
            profilePictureUrl: user.profilePictureUrl || "",
          });
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    })();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");
    setSubmitting(true);
    try {
      const updated = await updateProfile(formData);
      setProfile(updated);
      setSuccessMsg("Profile updated successfully!");
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || "Failed to update profile.");
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="profile-page"><p>Loading profile...</p></div>;
  }

  const currentProfile = profile || user || {};

  return (
    <div className="profile-page">
      <style>{profileStyles}</style>

      <div className="profile-card">
        <div className="profile-header">
          {currentProfile.profilePictureUrl ? (
            <img
              src={currentProfile.profilePictureUrl}
              alt={currentProfile.name}
              className="profile-avatar"
            />
          ) : (
            <div className="profile-avatar">
              {(currentProfile.name || "U")[0].toUpperCase()}
            </div>
          )}
          <div className="profile-identity">
            <h1 className="profile-name">{currentProfile.name}</h1>
            <p className="profile-email">{currentProfile.email}</p>
            <span className="role-badge">{currentProfile.role || "Employee"}</span>
          </div>
        </div>

        <h2 className="section-title">Organization Details</h2>
        <div className="readonly-grid">
          <div className="readonly-item">
            <span className="readonly-label">Employee ID</span>
            <p className="readonly-value">{currentProfile.employeeId || "Not assigned"}</p>
          </div>
          <div className="readonly-item">
            <span className="readonly-label">Department</span>
            <p className="readonly-value">{currentProfile.department || "General"}</p>
          </div>
          <div className="readonly-item">
            <span className="readonly-label">Designation</span>
            <p className="readonly-value">{currentProfile.designation || "Team Member"}</p>
          </div>
          <div className="readonly-item">
            <span className="readonly-label">Status</span>
            <p className="readonly-value">{currentProfile.isActive ? "Active" : "Inactive"}</p>
          </div>
        </div>

        <h2 className="section-title">Self-Service Profile Details</h2>
        {successMsg && <div className="alert-success">{successMsg}</div>}
        {errorMsg && <div className="alert-error">{errorMsg}</div>}

        <form onSubmit={handleSubmit} className="form-grid" style={{ marginTop: 16 }}>
          <div className="form-group">
            <label htmlFor="phone">Phone Number</label>
            <input
              id="phone"
              type="text"
              placeholder="+1 (555) 000-0000"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="address">Address</label>
            <textarea
              id="address"
              rows="3"
              placeholder="Enter your mailing address"
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
            />
          </div>

          <div className="form-group">
            <label htmlFor="profilePictureUrl">Profile Picture URL</label>
            <input
              id="profilePictureUrl"
              type="url"
              placeholder="https://example.com/avatar.jpg"
              value={formData.profilePictureUrl}
              onChange={(e) => setFormData({ ...formData, profilePictureUrl: e.target.value })}
            />
          </div>

          <button type="submit" className="submit-btn" disabled={submitting}>
            {submitting ? "Saving..." : "Save Changes"}
          </button>
        </form>
      </div>
    </div>
  );
}