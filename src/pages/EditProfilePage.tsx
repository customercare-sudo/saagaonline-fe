import { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { User, Mail, Phone, Camera, ImageIcon } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useAuth } from '@/contexts/AuthContext';
import { userApi, UserProfile } from '@/lib/api';
import { toast } from 'sonner';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export default function EditProfilePage() {
  const navigate = useNavigate();
  const { user, refreshUser } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showPhotoDialog, setShowPhotoDialog] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');

  useEffect(() => {
    loadProfile();
  }, []);

  const loadProfile = async () => {
    try {
      const data = await userApi.getProfile();
      setProfile(data);
      setName(data.name || '');
      setEmail(data.email || '');
      setPhone(data.phone || '');
    } catch (error) {
      console.error('Failed to load profile:', error);
      // Use auth context data as fallback
      setName(user?.name || '');
      setEmail(user?.email || '');
    } finally {
      setIsLoading(false);
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        toast.error('Image size must be less than 5MB');
        return;
      }
      
      const reader = new FileReader();
      reader.onloadend = () => {
        setProfilePhoto(reader.result as string);
        setShowPhotoDialog(false);
        toast.success('Profile photo updated locally. Backend integration required for permanent storage.');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleRemovePhoto = () => {
    setProfilePhoto(null);
    setShowPhotoDialog(false);
    toast.success('Profile photo removed');
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) {
      toast.error('Name is required');
      return;
    }

    setIsSaving(true);
    try {
      await userApi.updateProfile({
        name,
        phone: phone || undefined,
      });
      await refreshUser();
      toast.success('Profile updated successfully');
      navigate('/profile');
    } catch (error) {
      console.error('Failed to update profile:', error);
      toast.error('Failed to update profile');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen" style={{ background: 'var(--sheet)' }}>
        <PageHeader title="Edit Profile" />
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-[#0FB981] border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Edit Profile" />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="p-4"
      >
        {/* Avatar */}
        <div className="flex justify-center mb-6">
          <div className="relative">
            {profilePhoto ? (
              <img
                src={profilePhoto}
                alt="Profile"
                className="w-24 h-24 rounded-full object-cover ring-4 ring-[#0FB981]/20"
              />
            ) : (
              <div className="w-24 h-24 rounded-full flex items-center justify-center" style={{ background: 'linear-gradient(140deg,#0B6E52,#0A3C63)' }}>
                <span className="text-4xl font-bold text-white">
                  {name.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={() => setShowPhotoDialog(true)}
              className="absolute bottom-0 right-0 w-8 h-8 rounded-full flex items-center justify-center shadow-lg transition-colors"
              style={{ background: 'linear-gradient(140deg,#0FB981,#4FE3AE)' }}
            >
              <Camera className="w-4 h-4 text-[#04241E]" />
            </button>
          </div>
        </div>

        {/* Hidden file input */}
        <input
          type="file"
          ref={fileInputRef}
          onChange={handlePhotoUpload}
          accept="image/*"
          className="hidden"
        />

        {/* Photo Upload Dialog */}
        <Dialog open={showPhotoDialog} onOpenChange={setShowPhotoDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Profile Photo</DialogTitle>
            </DialogHeader>
            <div className="space-y-3">
              <Button
                type="button"
                variant="outline"
                className="w-full justify-start gap-3"
                onClick={() => fileInputRef.current?.click()}
              >
                <ImageIcon className="w-5 h-5" />
                Choose from gallery
              </Button>
              {profilePhoto && (
                <Button
                  type="button"
                  variant="outline"
                  className="w-full justify-start gap-3 text-destructive hover:text-destructive"
                  onClick={handleRemovePhoto}
                >
                  <Camera className="w-5 h-5" />
                  Remove photo
                </Button>
              )}
              <p className="text-xs text-[#6D8F89] text-center">
                Maximum file size: 5MB
              </p>
            </div>
          </DialogContent>
        </Dialog>

        {/* Form */}
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name" className="text-[#07302A]">Full Name</Label>
            <div className="relative">
              <User className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
              <Input
                id="name"
                placeholder="Enter your full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="pl-12"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="email" className="text-[#07302A]">Email</Label>
            <div className="relative">
              <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
              <Input
                id="email"
                type="email"
                value={email}
                disabled
                className="pl-12 bg-secondary/50"
              />
            </div>
            <p className="text-xs text-[#6D8F89]">
              Email cannot be changed
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="text-[#07302A]">Phone Number</Label>
            <div className="relative">
              <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#6D8F89]" />
              <Input
                id="phone"
                type="tel"
                placeholder="+65 1234 5678"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="pl-12"
              />
            </div>
          </div>

          <div className="pt-4 space-y-3">
            <Button
              type="submit"
              size="xl"
              className="w-full"
              disabled={isSaving}
            >
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xl"
              className="w-full"
              onClick={() => navigate('/profile')}
            >
              Cancel
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}
