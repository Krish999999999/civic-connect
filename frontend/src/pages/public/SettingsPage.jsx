import { useState } from 'react';
import { Save, KeyRound, UserCircle2, Shield } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authApi, extractErrorMessage } from '../../services/api';
import { PageHeader, formatDate } from '../../components/UI';

export default function SettingsPage() {
  const { user, updateUserState } = useAuth();
  const toast = useToast();

  const [profile, setProfile] = useState({
    full_name: user?.full_name || '',
    phone: user?.phone || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({
    current_password: '',
    new_password: '',
    confirm_password: '',
  });
  const [savingPw, setSavingPw] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authApi.updateProfile(profile);
      updateUserState(res.data.data.user);
      toast.success('Profile updated successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (passwords.new_password !== passwords.confirm_password) {
      return toast.error('New passwords do not match.');
    }
    setSavingPw(true);
    try {
      await authApi.changePassword({
        current_password: passwords.current_password,
        new_password: passwords.new_password,
      });
      setPasswords({ current_password: '', new_password: '', confirm_password: '' });
      toast.success('Password changed successfully.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSavingPw(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Profile & Account Settings"
        subtitle="Manage your personal information and security credentials."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="card p-6">
          <div className="flex flex-col items-center text-center">
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#142B4A] text-white">
              <UserCircle2 className="h-11 w-11 text-[#14B8A6]" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-[#142B4A]">{user?.full_name}</h2>
            <p className="text-sm text-slate-500">{user?.email}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-[#2563EB]">
              <Shield className="h-3.5 w-3.5" />
              {(user?.role || '').replace('_', ' ')}
            </span>
            <p className="mt-4 text-xs text-slate-400">
              Member since {formatDate(user?.created_at)}
            </p>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <form onSubmit={handleSaveProfile} className="card p-6 space-y-4">
            <h3 className="text-base font-bold text-[#142B4A]">Personal Information</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Full Name</label>
                <input
                  required
                  className="input"
                  value={profile.full_name}
                  onChange={(e) => setProfile((p) => ({ ...p, full_name: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Phone Number</label>
                <input
                  className="input"
                  placeholder="512-555-0100"
                  value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                />
              </div>
            </div>
            <div>
              <label className="label">Email Address (Read-Only)</label>
              <input className="input" value={user?.email || ''} disabled />
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingProfile} className="btn-primary">
                <Save className="h-4 w-4" /> {savingProfile ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          <form onSubmit={handleChangePassword} className="card p-6 space-y-4">
            <h3 className="text-base font-bold text-[#142B4A]">Change Password</h3>
            <div>
              <label className="label">Current Password</label>
              <input
                type="password"
                required
                className="input"
                value={passwords.current_password}
                onChange={(e) => setPasswords((p) => ({ ...p, current_password: e.target.value }))}
              />
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="label">New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="input"
                  value={passwords.new_password}
                  onChange={(e) => setPasswords((p) => ({ ...p, new_password: e.target.value }))}
                />
              </div>
              <div>
                <label className="label">Confirm New Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  className="input"
                  value={passwords.confirm_password}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirm_password: e.target.value }))}
                />
              </div>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={savingPw} className="btn-navy">
                <KeyRound className="h-4 w-4" /> {savingPw ? 'Updating...' : 'Update Password'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
