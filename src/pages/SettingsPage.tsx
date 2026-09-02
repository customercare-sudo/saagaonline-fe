import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Bell, Moon, Globe, Shield, Smartphone } from 'lucide-react';
import { PageHeader } from '@/components/PageHeader';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { toast } from 'sonner';
import { useTheme } from 'next-themes';

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [settings, setSettings] = useState({
    pushNotifications: true,
    emailNotifications: true,
    orderUpdates: true,
    promotions: false,
    language: 'English',
    twoFactor: false,
  });

  // Wait for mount to avoid hydration mismatch
  useEffect(() => {
    setMounted(true);
  }, []);

  const handleToggle = (key: keyof typeof settings) => {
    setSettings((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
    toast.success('Setting updated');
  };

  const handleDarkModeToggle = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
    toast.success(`${theme === 'dark' ? 'Light' : 'Dark'} mode enabled`);
  };

  const handleLanguageChange = (value: string) => {
    setSettings((prev) => ({
      ...prev,
      language: value,
    }));
    toast.success('Language preference saved');
  };

  const isDarkMode = mounted && theme === 'dark';

  return (
    <div className="min-h-screen pb-24" style={{ background: 'var(--sheet)' }}>
      <PageHeader title="Settings" />

      <div className="p-4 space-y-6">
        {/* Notifications */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h2 className="font-display font-semibold text-sm text-[#6D8F89] mb-3 px-1">
            Notifications
          </h2>
          <div className="v3-card overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-[rgba(7,48,42,.07)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <Bell className="w-5 h-5 text-[#0FB981]" />
                </div>
                <div>
                  <p className="font-medium text-[#07302A]">Push Notifications</p>
                  <p className="text-xs text-[#6D8F89]">
                    Receive push notifications on your device
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.pushNotifications}
                onCheckedChange={() => handleToggle('pushNotifications')}
              />
            </div>

            <div className="flex items-center justify-between p-4 border-b border-[rgba(7,48,42,.07)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <Bell className="w-5 h-5 text-[#0FB981]" />
                </div>
                <div>
                  <p className="font-medium text-[#07302A]">Email Notifications</p>
                  <p className="text-xs text-[#6D8F89]">
                    Receive email updates about your orders
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.emailNotifications}
                onCheckedChange={() => handleToggle('emailNotifications')}
              />
            </div>

            <div className="flex items-center justify-between p-4 border-b border-[rgba(7,48,42,.07)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <Smartphone className="w-5 h-5 text-[#0FB981]" />
                </div>
                <div>
                  <p className="font-medium text-[#07302A]">Order Updates</p>
                  <p className="text-xs text-[#6D8F89]">
                    Get notified about order status changes
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.orderUpdates}
                onCheckedChange={() => handleToggle('orderUpdates')}
              />
            </div>

            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <Bell className="w-5 h-5 text-[#0FB981]" />
                </div>
                <div>
                  <p className="font-medium text-[#07302A]">Promotions</p>
                  <p className="text-xs text-[#6D8F89]">
                    Receive promotional offers and deals
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.promotions}
                onCheckedChange={() => handleToggle('promotions')}
              />
            </div>
          </div>
        </motion.section>

        {/* Appearance */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <h2 className="font-display font-semibold text-sm text-[#6D8F89] mb-3 px-1">
            Appearance
          </h2>
          <div className="v3-card overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-[rgba(7,48,42,.07)]">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <Moon className="w-5 h-5 text-[#0FB981]" />
                </div>
                <div>
                  <p className="font-medium text-[#07302A]">Dark Mode</p>
                  <p className="text-xs text-[#6D8F89]">
                    Switch to dark theme
                  </p>
                </div>
              </div>
              <Switch
                checked={isDarkMode}
                onCheckedChange={handleDarkModeToggle}
              />
            </div>

            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <Globe className="w-5 h-5 text-[#0FB981]" />
                </div>
                <div>
                  <p className="font-medium text-[#07302A]">Language</p>
                  <p className="text-xs text-[#6D8F89]">
                    Choose your preferred language
                  </p>
                </div>
              </div>
              <Select value={settings.language} onValueChange={handleLanguageChange}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="English">English</SelectItem>
                  <SelectItem value="Chinese">中文</SelectItem>
                  <SelectItem value="Malay">Bahasa Melayu</SelectItem>
                  <SelectItem value="Tamil">தமிழ்</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <p className="text-xs text-[#6D8F89] px-1 mt-2">
            Note: Language preference is saved but full translation is coming soon.
          </p>
        </motion.section>

        {/* Security */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <h2 className="font-display font-semibold text-sm text-[#6D8F89] mb-3 px-1">
            Security
          </h2>
          <div className="v3-card overflow-hidden">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'rgba(15,185,129,.1)' }}>
                  <Shield className="w-5 h-5 text-[#0FB981]" />
                </div>
                <div>
                  <p className="font-medium text-[#07302A]">Two-Factor Authentication</p>
                  <p className="text-xs text-[#6D8F89]">
                    Add an extra layer of security
                  </p>
                </div>
              </div>
              <Switch
                checked={settings.twoFactor}
                onCheckedChange={() => handleToggle('twoFactor')}
              />
            </div>
          </div>
        </motion.section>

        {/* App Info */}
        <motion.section
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-center text-sm text-[#6D8F89]"
        >
          <p>Saaga Online v1.0.0</p>
          <p className="mt-1">© 2024 Saaga Online. All rights reserved.</p>
        </motion.section>
      </div>
    </div>
  );
}
