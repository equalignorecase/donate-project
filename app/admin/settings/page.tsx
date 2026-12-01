'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  CreditCard,
  Volume2,
  Sparkles,
  ShieldCheck,
  Play,
  Square,
  UploadCloud,
  Save,
  Loader2,
  Sliders,
  ExternalLink,
  Smartphone,
  Banknote,
  Clock,
  VolumeX,
  Volume1,
  PlayCircle,
  Image as ImageIcon,
  Globe,
  RotateCcw,
  Activity,
  CheckCircle2,
  AlertCircle,
  Trash2,
  X,
  Palette,
  LayoutGrid
} from 'lucide-react';
import { AlertSettings } from '@/lib/types/database';
import { Skeleton } from '@/app/components';
import { SocialPlatformIcon } from '@/app/components/SocialPlatformIcon';
import {
  DONATE_PAGE_ACCENT_PRESETS,
  DONATE_PAGE_DEFAULTS,
  DONATE_PAGE_SETTING_KEYS,
  getDonatePageProfile,
  heroPositionToObjectPosition,
  type SocialPlatform
} from '@/lib/donate-page-profile';
import { useAdmin } from '../AdminContext';
import { ALERT_SOUND_PRESETS } from '@/lib/constants';

type SettingsTab = 'payment' | 'audio' | 'automation' | 'donatePage';

const SOCIAL_LINK_FIELDS: ReadonlyArray<{
  settingKey: keyof Pick<
    AlertSettings,
    | 'donate_page_social_discord'
    | 'donate_page_social_tiktok'
    | 'donate_page_social_youtube'
    | 'donate_page_social_twitch'
    | 'donate_page_social_x_ig'
  >;
  id: string;
  label: string;
  placeholder: string;
  platform: SocialPlatform;
}> = [
  {
    settingKey: DONATE_PAGE_SETTING_KEYS.socialDiscord,
    id: 'settingDonateDiscord',
    label: 'Discord',
    placeholder: 'https://discord.gg/...',
    platform: 'discord'
  },
  {
    settingKey: DONATE_PAGE_SETTING_KEYS.socialTiktok,
    id: 'settingDonateTiktok',
    label: 'TikTok',
    placeholder: 'https://www.tiktok.com/@...',
    platform: 'tiktok'
  },
  {
    settingKey: DONATE_PAGE_SETTING_KEYS.socialYoutube,
    id: 'settingDonateYoutube',
    label: 'YouTube',
    placeholder: 'https://www.youtube.com/@...',
    platform: 'youtube'
  },
  {
    settingKey: DONATE_PAGE_SETTING_KEYS.socialTwitch,
    id: 'settingDonateTwitch',
    label: 'Twitch',
    placeholder: 'https://www.twitch.tv/...',
    platform: 'twitch'
  },
  {
    settingKey: DONATE_PAGE_SETTING_KEYS.socialInstagramOrX,
    id: 'settingDonateXIg',
    label: 'Instagram / X',
    placeholder: 'https://www.instagram.com/... หรือ https://x.com/...',
    platform: 'instagram'
  }
];

export default function AdminSettingsPage() {
  const { showToast, handleUnauthorized } = useAdmin();
  const [activeTab, setActiveTab] = useState<SettingsTab>('payment');
  const [savedSettings, setSavedSettings] = useState<AlertSettings | null>(null);
  const [settings, setSettings] = useState<AlertSettings>({
    promptpay_id: '',
    receiver_name: '',
    receiver_account: '',
    min_donate: '5',
    alert_duration: 8,
    alert_volume: 80,
    alert_sound_url: '/sounds/alert.mp3',
    tts_enabled: 'true',
    tts_min_amount: 20,
    media_share_enabled: 'false',
    media_share_min_amount: 20,
    media_share_max_duration: 60,
    media_share_volume: 70,
    [DONATE_PAGE_SETTING_KEYS.name]: DONATE_PAGE_DEFAULTS.name,
    [DONATE_PAGE_SETTING_KEYS.handle]: DONATE_PAGE_DEFAULTS.handle,
    [DONATE_PAGE_SETTING_KEYS.bio]: DONATE_PAGE_DEFAULTS.bio,
    [DONATE_PAGE_SETTING_KEYS.avatarUrl]: DONATE_PAGE_DEFAULTS.avatarUrl,
    [DONATE_PAGE_SETTING_KEYS.heroUrl]: DONATE_PAGE_DEFAULTS.heroUrl,
    [DONATE_PAGE_SETTING_KEYS.socialDiscord]: '',
    [DONATE_PAGE_SETTING_KEYS.socialTiktok]: '',
    [DONATE_PAGE_SETTING_KEYS.socialYoutube]: '',
    [DONATE_PAGE_SETTING_KEYS.socialTwitch]: '',
    [DONATE_PAGE_SETTING_KEYS.socialInstagramOrX]: ''
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isPlayingAlertSound, setIsPlayingAlertSound] = useState<boolean>(false);
  const [uploadingSound, setUploadingSound] = useState<boolean>(false);
  const [uploadingImage, setUploadingImage] = useState<'avatar' | 'hero' | null>(null);
  const [soundMode, setSoundMode] = useState<'preset' | 'custom'>('preset');
  const [tmHealthLoading, setTmHealthLoading] = useState<boolean>(false);
  const [tmHealthResult, setTmHealthResult] = useState<{
    status: 'online' | 'offline';
    statusCode?: number;
    latencyMs?: number;
    message?: string;
    apiUrl?: string;
    data?: Record<string, unknown>;
  } | null>(null);
  const alertSoundRef = useRef<HTMLAudioElement | null>(null);

  const handleTestAlertSound = () => {
    if (alertSoundRef.current) {
      alertSoundRef.current.pause();
      alertSoundRef.current = null;
      setIsPlayingAlertSound(false);
      return;
    }

    const soundUrl = (settings.alert_sound_url || '/sounds/alert.mp3').trim();
    const vol = Math.min(Math.max((Number(settings.alert_volume ?? 80)) / 100, 0), 1);

    try {
      setIsPlayingAlertSound(true);
      const audio = new Audio(soundUrl);
      audio.volume = vol;
      alertSoundRef.current = audio;

      audio.onended = () => {
        setIsPlayingAlertSound(false);
        alertSoundRef.current = null;
      };
      audio.onerror = () => {
        setIsPlayingAlertSound(false);
        alertSoundRef.current = null;
        showToast('ไม่สามารถเล่นไฟล์เสียงกระดิ่งนี้ได้ ตรวจสอบ URL หรือไฟล์', 'error');
      };

      audio.play().catch(() => {
        setIsPlayingAlertSound(false);
        alertSoundRef.current = null;
      });
    } catch {
      setIsPlayingAlertSound(false);
      alertSoundRef.current = null;
    }
  };

  const uploadMediaFile = async (file: File): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);

    const adminToken = typeof window !== 'undefined' ? (localStorage.getItem('donate_admin_token') || '') : '';
    const headers: Record<string, string> = {};
    if (adminToken) {
      headers['x-admin-token'] = adminToken;
      headers['Authorization'] = `Bearer ${adminToken}`;
    }

    const res = await fetch('/api/admin/upload-media', {
      method: 'POST',
      headers,
      body: formData
    });

    const data = await res.json();
    if (!res.ok || !data.success || !data.url) {
      throw new Error(data.message || 'อัปโหลดไฟล์ไม่สำเร็จ');
    }

    return String(data.url);
  };

  const handleSoundUpload = async (file: File) => {
    setUploadingSound(true);
    try {
      const url = await uploadMediaFile(file);
      setSettings(prev => ({ ...prev, alert_sound_url: url }));
      setSoundMode('custom');
      showToast('อัปโหลดไฟล์เสียงสำเร็จ');
    } catch (err: any) {
      showToast(err.message || 'เกิดข้อผิดพลาดในการอัปโหลดไฟล์เสียง', 'error');
    } finally {
      setUploadingSound(false);
    }
  };

  const handleDonateImageUpload = async (target: 'avatar' | 'hero', file: File) => {
    setUploadingImage(target);
    try {
      const url = await uploadMediaFile(file);
      const key = target === 'avatar' ? DONATE_PAGE_SETTING_KEYS.avatarUrl : DONATE_PAGE_SETTING_KEYS.heroUrl;
      setSettings(prev => ({ ...prev, [key]: url }));
      showToast(target === 'avatar' ? 'อัปโหลดรูปโปรไฟล์สำเร็จ (กดบันทึกเพื่อยืนยัน)' : 'อัปโหลดภาพพื้นหลังสำเร็จ (กดบันทึกเพื่อยืนยัน)');
    } catch (err: any) {
      showToast(err.message || 'เกิดข้อผิดพลาดในการอัปโหลดรูปภาพ', 'error');
    } finally {
      setUploadingImage(null);
    }
  };

  const handleCheckTrueMoneyHealth = async () => {
    setTmHealthLoading(true);
    try {
      const adminToken = typeof window !== 'undefined' ? (localStorage.getItem('donate_admin_token') || '') : '';
      const headers: Record<string, string> = {};
      if (adminToken) {
        headers['x-admin-token'] = adminToken;
        headers['Authorization'] = `Bearer ${adminToken}`;
      }

      const res = await fetch('/api/admin/truemoney/health', {
        headers,
        cache: 'no-store'
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (data.status === 'online') {
        setTmHealthResult({
          status: 'online',
          statusCode: data.statusCode || 200,
          latencyMs: data.latencyMs,
          apiUrl: data.apiUrl,
          data: data.data
        });
        showToast(`TrueMoney API ออนไลน์ปกติ (${data.latencyMs} ms)`);
      } else {
        setTmHealthResult({
          status: 'offline',
          statusCode: data.statusCode,
          latencyMs: data.latencyMs,
          apiUrl: data.apiUrl,
          message: data.message || 'ไม่สามารถเชื่อมต่อได้'
        });
        showToast(`TrueMoney API ออฟไลน์: ${data.message || 'เชื่อมต่อไม่สำเร็จ'}`);
      }
    } catch (err: any) {
      setTmHealthResult({
        status: 'offline',
        message: err.message || 'เกิดข้อผิดพลาดในการตรวจสอบสถานะ'
      });
      showToast('เกิดข้อผิดพลาดในการตรวจสอบสถานะ API');
    } finally {
      setTmHealthLoading(false);
    }
  };

  useEffect(() => {
    const fetchSettings = async () => {
      setIsLoading(true);
      try {
        const res = await fetch('/api/admin/settings', {
          headers: { 'Content-Type': 'application/json' }
        });
        if (res.status === 401) {
          handleUnauthorized();
          return;
        }
        const data = await res.json();
        if (data.success && data.settings) {
          const definedSettings = Object.fromEntries(
            Object.entries(data.settings).filter(([, value]) => value !== undefined && value !== null)
          );
          setSettings((prev) => {
            const merged = { ...prev, ...definedSettings };
            setSavedSettings(merged);
            return merged;
          });
          if (data.settings.alert_sound_url) {
            const isPreset = ALERT_SOUND_PRESETS.some(p => p.id !== 'custom' && p.id === data.settings.alert_sound_url);
            setSoundMode(isPreset ? 'preset' : 'custom');
          }
        }
      } catch (err) {
        console.error('Error fetching settings:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchSettings();
  }, [handleUnauthorized]);

  const handleSaveSettings = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setIsSaving(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      if (res.status === 401) {
        handleUnauthorized();
        return;
      }
      const data = await res.json();
      if (data.success) {
        setSavedSettings(settings);
        showToast('บันทึกการตั้งค่าเรียบร้อยแล้ว');
      } else {
        showToast(data.message || 'บันทึกการตั้งค่าไม่สำเร็จ');
      }
    } catch (e: any) {
      showToast('เกิดข้อผิดพลาด: ' + e.message);
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return <SettingsSkeleton />;
  }

  const currentVolume = Number(settings.alert_volume ?? 80);
  const donatePreviewProfile = getDonatePageProfile(
    settings as unknown as Record<string, string | number | boolean | undefined>
  );

  return (
    <div>
      {/* Top Header Bar */}
      <div className="settings-page-header">
        <div className="settings-header-info">
          <h1>
            <Sliders size={22} />
            <span>ตั้งค่าระบบ</span>
          </h1>
          <p>จัดการช่องทางรับเงิน, การแจ้งเตือน OBS Studio, และระบบความปลอดภัยสลิป</p>
        </div>

        <button
          type="button"
          className="btn"
          onClick={() => handleSaveSettings()}
          disabled={isSaving}
        >
          {isSaving ? <Loader2 size={16} className="spinner" /> : <Save size={16} />}
          <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า'}</span>
        </button>
      </div>

      {/* Tabs Navigation */}
      <div className="tabs-header">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'payment' ? 'active' : ''}`}
          onClick={() => setActiveTab('payment')}
        >
          <CreditCard size={16} />
          <span>การรับเงิน &amp; ความปลอดภัย</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'audio' ? 'active' : ''}`}
          onClick={() => setActiveTab('audio')}
        >
          <Volume2 size={16} />
          <span>OBS Alert &amp; เสียง</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'automation' ? 'active' : ''}`}
          onClick={() => setActiveTab('automation')}
        >
          <Sparkles size={16} />
          <span>TTS, Media Share &amp; ระดับยอดเงิน</span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'donatePage' ? 'active' : ''}`}
          onClick={() => setActiveTab('donatePage')}
        >
          <Globe size={16} />
          <span>หน้าโดเนท &amp; โปรไฟล์</span>
        </button>
      </div>

      <form onSubmit={handleSaveSettings}>
        {/* ================= TAB 1: PAYMENT & SECURITY ================= */}
        {activeTab === 'payment' && (
          <div>
            {/* Card: Payment Methods */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <Smartphone size={18} />
                </div>
                <div>
                  <div className="settings-card-title">ช่องทางการรับชำระเงิน</div>
                  <div className="settings-card-desc">
                    กำหนดหมายเลขบัญชีสำหรับสร้าง QR Code พร้อมเพย์ และการรับเงินผ่าน TrueMoney Wallet
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="settingPromptPayId">
                    หมายเลข PromptPay (เบอร์โทรศัพท์ หรือ เลขบัตรประชาชน)
                  </label>
                  <input
                    type="text"
                    id="settingPromptPayId"
                    className="input-control"
                    placeholder="เช่น 0812345678 หรือ 1234567890123"
                    value={settings.promptpay_id || ''}
                    onChange={(e) => setSettings({ ...settings, promptpay_id: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="settingTrueMoneyPhone">
                    เบอร์ TrueMoney Wallet รับเงิน (10 หลัก)
                  </label>
                  <input
                    type="text"
                    id="settingTrueMoneyPhone"
                    className="input-control"
                    placeholder="เช่น 0812345678"
                    value={settings.truemoney_phone || ''}
                    onChange={(e) => setSettings({ ...settings, truemoney_phone: e.target.value })}
                  />

                  {/* TrueMoney API Health Check */}
                  <div style={{ marginTop: '10px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <button
                        type="button"
                        className="btn secondary sm"
                        onClick={handleCheckTrueMoneyHealth}
                        disabled={tmHealthLoading}
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          cursor: tmHealthLoading ? 'wait' : 'pointer'
                        }}
                      >
                        {tmHealthLoading ? (
                          <Loader2 size={13} className="spinner" />
                        ) : (
                          <Activity size={13} />
                        )}
                        <span>{tmHealthLoading ? 'กำลังตรวจสอบ...' : 'ทดสอบ API TrueWallet (Health)'}</span>
                      </button>

                      {tmHealthResult && (
                        <span
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '5px',
                            padding: '4px 10px',
                            borderRadius: '999px',
                            fontSize: '12px',
                            fontWeight: 600,
                            background: tmHealthResult.status === 'online' ? 'rgba(34, 197, 94, 0.12)' : 'rgba(239, 68, 68, 0.12)',
                            color: tmHealthResult.status === 'online' ? '#22c55e' : '#ef4444',
                            border: `1px solid ${tmHealthResult.status === 'online' ? 'rgba(34, 197, 94, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
                          }}
                        >
                          {tmHealthResult.status === 'online' ? (
                            <CheckCircle2 size={13} />
                          ) : (
                            <AlertCircle size={13} />
                          )}
                          <span>
                            {tmHealthResult.status === 'online'
                              ? `ออนไลน์ (Online) • ${tmHealthResult.latencyMs} ms`
                              : `ออฟไลน์ (Offline)${tmHealthResult.latencyMs ? ` • ${tmHealthResult.latencyMs} ms` : ''}`}
                          </span>
                        </span>
                      )}
                    </div>

                    {tmHealthResult && tmHealthResult.status === 'offline' && (
                      <div style={{ fontSize: '12px', color: '#ef4444', marginTop: '6px' }}>
                        {tmHealthResult.message}
                      </div>
                    )}

                    {tmHealthResult && tmHealthResult.status === 'online' && (
                      <div style={{ fontSize: '11.5px', color: 'var(--text-muted)', marginTop: '6px' }}>
                        Endpoint: <code>{tmHealthResult.apiUrl}</code> (HTTP {tmHealthResult.statusCode})
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="form-row" style={{ marginBottom: 0 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="settingMinDonate">
                    ยอดโดเนทขั้นต่ำ (บาท)
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type="number"
                      id="settingMinDonate"
                      className="input-control"
                      min="1"
                      value={settings.min_donate || '1'}
                      onChange={(e) => setSettings({ ...settings, min_donate: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card: Slip Verification Security */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <ShieldCheck size={18} />
                </div>
                <div>
                  <div className="settings-card-title">การตรวจสอบสลิปและบัญชีผู้รับ (SlipOK)</div>
                  <div className="settings-card-desc">
                    ระบุชื่อและเลขบัญชีเพื่อตรวจสอบสลิปโอนเงิน ป้องกันการส่งสลิปปลอมหรือโอนผิดบัญชี
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="settingReceiverName">
                    ชื่อผู้รับเงินในบัญชี (คั่นหลายชื่อด้วยเครื่องหมายจุลภาค ,)
                  </label>
                  <input
                    type="text"
                    id="settingReceiverName"
                    className="input-control"
                    placeholder="เช่น นาย สมชาย ใจดี, SOMCHAI"
                    value={settings.receiver_name || ''}
                    onChange={(e) => setSettings({ ...settings, receiver_name: e.target.value })}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="settingReceiverAccount">
                    เลขบัญชีธนาคารผู้รับ (คั่นหลายเลขบัญชีด้วยเครื่องหมายจุลภาค ,)
                  </label>
                  <input
                    type="text"
                    id="settingReceiverAccount"
                    className="input-control"
                    placeholder="เช่น 1234567890, 9876543210"
                    value={settings.receiver_account || ''}
                    onChange={(e) => setSettings({ ...settings, receiver_account: e.target.value })}
                  />
                </div>
              </div>

              <div className="settings-info-callout">
                <ShieldCheck size={18} style={{ flexShrink: 0, marginTop: '2px', color: 'var(--accent)' }} />
                <div>
                  <strong>คำแนะนำสำหรับ SlipOK:</strong> หากต้องการให้ระบบตรวจสอบผ่านทั้งการสแกน QR PromptPay และการโอนตรงเข้าเลขบัญชีธนาคาร ให้เปิด{' '}
                  <a href="https://slipok.com" target="_blank" rel="noopener noreferrer">
                    SlipOK Dashboard <ExternalLink size={12} style={{ display: 'inline', verticalAlign: 'middle' }} />
                  </a>{' '}
                  แล้วระบุทั้ง <strong>เบอร์พร้อมเพย์</strong> และ <strong>เลขที่บัญชีธนาคาร</strong> ไว้ในสาขา (Branch) เพื่อป้องกัน Error 1014
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: OBS ALERT & AUDIO ================= */}
        {activeTab === 'audio' && (
          <div>
            {/* Card: OBS Screen Timing & Volume */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <Clock size={18} />
                </div>
                <div>
                  <div className="settings-card-title">ระยะเวลาและการแสดงผลบน OBS Studio</div>
                  <div className="settings-card-desc">
                    ตั้งค่าระยะเวลาการแสดงกล่อง Alert และความดังของเสียงเตือน
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="settingAlertDuration">
                    ระยะเวลาแสดง Alert บนหน้าจอ (วินาที)
                  </label>
                  <input
                    type="number"
                    id="settingAlertDuration"
                    className="input-control"
                    min="3"
                    max="30"
                    value={settings.alert_duration || 8}
                    onChange={(e) => setSettings({ ...settings, alert_duration: parseInt(e.target.value) || 8 })}
                  />
                </div>

                <div className="form-group">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label className="form-label" htmlFor="settingAlertVolume" style={{ marginBottom: 0 }}>
                      ระดับเสียงแจ้งเตือน
                    </label>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                      {currentVolume}%
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                    {currentVolume === 0 ? (
                      <VolumeX size={18} style={{ color: 'var(--text-dim)' }} />
                    ) : (
                      <Volume1 size={18} style={{ color: 'var(--accent)' }} />
                    )}
                    <input
                      type="range"
                      id="settingAlertVolume"
                      min="0"
                      max="100"
                      value={currentVolume}
                      onChange={(e) => setSettings({ ...settings, alert_volume: parseInt(e.target.value) || 0 })}
                      style={{ flex: 1, cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card: Alert Audio Sound */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <Volume2 size={18} />
                </div>
                <div>
                  <div className="settings-card-title">ไฟล์เสียงแจ้งเตือน (Alert Sound)</div>
                  <div className="settings-card-desc">
                    เลือกเสียงกระดิ่งมาตรฐาน หรืออัปโหลดไฟล์เสียงของคุณเอง (.mp3, .wav, .ogg)
                  </div>
                </div>
              </div>

              {/* Sound Player Bar */}
              <div className="settings-audio-bar">
                <div className="settings-audio-info">
                  <div className="settings-audio-wave">
                    <Volume2 size={18} />
                  </div>
                  <div>
                    <div style={{ fontSize: '13.5px', fontWeight: 600 }}>
                      {settings.alert_sound_url || '/sounds/alert.mp3'}
                    </div>
                    <div style={{ fontSize: '12px', color: 'var(--text-dim)' }}>
                      ความดังปัจจุบัน: {currentVolume}%
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  className={`btn sm ${isPlayingAlertSound ? 'danger' : 'secondary'}`}
                  onClick={handleTestAlertSound}
                >
                  {isPlayingAlertSound ? <Square size={14} /> : <Play size={14} />}
                  <span>{isPlayingAlertSound ? 'หยุดเล่นเสียง' : 'ทดลองฟังเสียง'}</span>
                </button>
              </div>

              {/* Sound Mode Segmented Switch */}
              <div className="settings-segmented" style={{ marginBottom: '16px' }}>
                <button
                  type="button"
                  className={`settings-segmented-btn ${soundMode === 'preset' ? 'active' : ''}`}
                  onClick={() => {
                    setSoundMode('preset');
                    const isCurrentPreset = ALERT_SOUND_PRESETS.some(p => p.id !== 'custom' && p.id === settings.alert_sound_url);
                    if (!isCurrentPreset) {
                      setSettings(prev => ({ ...prev, alert_sound_url: '/sounds/alert.mp3' }));
                    }
                  }}
                >
                  <Volume2 size={14} />
                  <span>เสียงมาตรฐาน (Preset)</span>
                </button>

                <button
                  type="button"
                  className={`settings-segmented-btn ${soundMode === 'custom' ? 'active' : ''}`}
                  onClick={() => setSoundMode('custom')}
                >
                  <UploadCloud size={14} />
                  <span>อัปโหลด / ลิงก์ไฟล์เสียง</span>
                </button>
              </div>

              {soundMode === 'preset' ? (
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="settingAlertSound">
                    เลือกเสียงกระดิ่งจากระบบ
                  </label>
                  <select
                    id="settingAlertSound"
                    className="input-control"
                    value={
                      ALERT_SOUND_PRESETS.some(p => p.id !== 'custom' && p.id === settings.alert_sound_url)
                        ? settings.alert_sound_url
                        : '/sounds/alert.mp3'
                    }
                    onChange={(e) => setSettings(prev => ({ ...prev, alert_sound_url: e.target.value }))}
                  >
                    {ALERT_SOUND_PRESETS.filter(p => p.id !== 'custom').map((p) => (
                      <option key={p.id} value={p.id}>{p.label}</option>
                    ))}
                  </select>
                </div>
              ) : (
                <div style={{
                  padding: '16px',
                  borderRadius: 'var(--radius-md)',
                  border: '1.5px dashed var(--border)',
                  background: 'var(--bg-page)'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
                    <span style={{ fontSize: '13px', fontWeight: 600 }}>อัปโหลดหรือระบุ URL ไฟล์เสียง</span>
                    <button
                      type="button"
                      className="btn sm secondary"
                      onClick={() => {
                        setSettings(prev => ({ ...prev, alert_sound_url: '/sounds/alert.mp3' }));
                        setSoundMode('preset');
                      }}
                      style={{ fontSize: '11.5px', padding: '4px 10px' }}
                    >
                      คืนค่าเสียงเดิม
                    </button>
                  </div>

                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <label className="btn sm secondary" style={{ cursor: 'pointer', whiteSpace: 'nowrap' }}>
                      <input
                        type="file"
                        accept=".mp3,.wav,.ogg"
                        style={{ display: 'none' }}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleSoundUpload(file);
                        }}
                      />
                      {uploadingSound ? <Loader2 size={14} className="spinner" /> : <UploadCloud size={14} />}
                      <span>{uploadingSound ? 'กำลังอัปโหลด...' : 'เลือกไฟล์จากเครื่อง'}</span>
                    </label>

                    <input
                      type="text"
                      className="input-control"
                      placeholder="หรือวาง URL เช่น /sounds/alert.mp3 หรือ https://..."
                      value={settings.alert_sound_url || ''}
                      onChange={(e) => setSettings(prev => ({ ...prev, alert_sound_url: e.target.value }))}
                      style={{ flex: 1, minWidth: '220px' }}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 3: AUTOMATION & TIERS ================= */}
        {activeTab === 'automation' && (
          <div>
            {/* Card: Text-to-Speech */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <Volume2 size={18} />
                </div>
                <div>
                  <div className="settings-card-title">ระบบอ่านออกเสียงอัตโนมัติ (Text-to-Speech)</div>
                  <div className="settings-card-desc">
                    ให้อ่านชื่อผู้สนับสนุน ยอดเงิน และข้อความโดเนทอัตโนมัติขณะมี Alert ขึ้นหน้าจอ
                  </div>
                </div>
              </div>

              <div className="form-row" style={{ marginBottom: 0 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="settingTtsEnabled">
                    สถานะการทำงาน TTS
                  </label>
                  <select
                    id="settingTtsEnabled"
                    className="input-control"
                    value={String(settings.tts_enabled)}
                    onChange={(e) => setSettings({ ...settings, tts_enabled: e.target.value })}
                  >
                    <option value="true">เปิดใช้งาน (อ่านชื่อ ยอดเงิน และข้อความ)</option>
                    <option value="false">ปิดใช้งาน</option>
                  </select>
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="settingTtsMinAmount">
                    ยอดเงินขั้นต่ำที่จะให้อ่าน TTS (บาท)
                  </label>
                  <input
                    type="number"
                    id="settingTtsMinAmount"
                    className="input-control"
                    min="1"
                    value={settings.tts_min_amount || 20}
                    onChange={(e) => setSettings({ ...settings, tts_min_amount: parseInt(e.target.value) || 0 })}
                  />
                </div>
              </div>
            </div>

            {/* Card: Media Share (YouTube Link) */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <PlayCircle size={18} />
                </div>
                <div>
                  <div className="settings-card-title">แชร์คลิป / เพลง YouTube (Media Share)</div>
                  <div className="settings-card-desc">
                    อนุญาตให้ผู้โดเนทเลือกเปิดสวิตช์แนบลิงก์ YouTube เพื่อเล่นขึ้นจอ OBS หลัง Alert &amp; TTS จบลง
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="settingMediaShareEnabled">
                    สถานะระบบแนบลิงก์หน้าโดเนท
                  </label>
                  <select
                    id="settingMediaShareEnabled"
                    className="input-control"
                    value={String(settings.media_share_enabled === 'true' || settings.media_share_enabled === true)}
                    onChange={(e) => setSettings({ ...settings, media_share_enabled: e.target.value })}
                  >
                    <option value="true">เปิดใช้งาน (ผู้โดเนทเลือกใส่หรือไม่ใส่ลิงก์ก็ได้)</option>
                    <option value="false">ปิดใช้งาน (ซ่อนช่องใส่ลิงก์บนหน้าโดเนท)</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="settingMediaShareMinAmount">
                    ยอดขั้นต่ำสำหรับแนบลิงก์ YouTube (บาท)
                  </label>
                  <input
                    type="number"
                    id="settingMediaShareMinAmount"
                    className="input-control"
                    min="1"
                    max="1000000"
                    value={settings.media_share_min_amount ?? 20}
                    onChange={(e) => setSettings({ ...settings, media_share_min_amount: parseInt(e.target.value, 10) || 1 })}
                  />
                </div>
              </div>

              <div className="form-row" style={{ marginBottom: 0 }}>
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="settingMediaShareMaxDuration">
                    ความยาวเล่นสูงสุดต่อคลิป (วินาที · 5-600 วิ)
                  </label>
                  <input
                    type="number"
                    id="settingMediaShareMaxDuration"
                    className="input-control"
                    min="5"
                    max="600"
                    value={settings.media_share_max_duration ?? 60}
                    onChange={(e) => setSettings({ ...settings, media_share_max_duration: parseInt(e.target.value, 10) || 60 })}
                  />
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label className="form-label" htmlFor="settingMediaShareVolume" style={{ marginBottom: 0 }}>
                      ระดับเสียงคลิป YouTube บน OBS
                    </label>
                    <span style={{ fontSize: '13px', fontWeight: 700, color: 'var(--accent)' }}>
                      {Number(settings.media_share_volume ?? 70)}%
                    </span>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginTop: '8px' }}>
                    {Number(settings.media_share_volume ?? 70) === 0 ? (
                      <VolumeX size={18} style={{ color: 'var(--text-dim)' }} />
                    ) : (
                      <Volume1 size={18} style={{ color: 'var(--accent)' }} />
                    )}
                    <input
                      type="range"
                      id="settingMediaShareVolume"
                      min="0"
                      max="100"
                      value={Number(settings.media_share_volume ?? 70)}
                      onChange={(e) => setSettings({ ...settings, media_share_volume: parseInt(e.target.value, 10) || 0 })}
                      style={{ flex: 1, cursor: 'pointer' }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Card: Tiered Text Colors */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <Sparkles size={18} />
                </div>
                <div>
                  <div className="settings-card-title">สีตัวอักษรตามระดับยอดเงิน (Tiered Colors)</div>
                  <div className="settings-card-desc">
                    แยกสีข้อความและไอคอนตามระดับจำนวนเงินโดเนท เพื่อไฮไลต์ยอดโดเนทพิเศษ
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="settingTieredEnabled">
                  สถานะเปิดใช้งาน Tiered Colors
                </label>
                <select
                  id="settingTieredEnabled"
                  className="input-control"
                  value={String(settings.alert_tiered_enabled !== 'false' && settings.alert_tiered_enabled !== false)}
                  onChange={(e) => setSettings({ ...settings, alert_tiered_enabled: e.target.value })}
                >
                  <option value="true">เปิดใช้งาน (เปลี่ยนสีตัวอักษรและไอคอนตามระดับยอดเงิน)</option>
                  <option value="false">ปิดใช้งาน (ใช้สีปกติเท่ากันทุกยอด)</option>
                </select>
              </div>

              {/* Tier Cards Grid */}
              <div className="settings-tier-grid">
                {/* Rare Tier */}
                <div className="settings-tier-item">
                  <div className="settings-tier-item-head">
                    <span className="settings-tier-badge" style={{ color: settings.alert_tiered_rare_color || '#00c6ff' }}>
                      <span className="settings-tier-dot" style={{ background: settings.alert_tiered_rare_color || '#00c6ff' }} />
                      <span>ระดับ Rare</span>
                    </span>
                  </div>

                  <div className="form-group" style={{ marginBottom: '10px' }}>
                    <label className="form-label" style={{ fontSize: '12px' }}>ยอดขั้นต่ำ (บาท)</label>
                    <input
                      type="number"
                      className="input-control"
                      min="1"
                      value={settings.alert_tiered_rare_min ?? 50}
                      onChange={(e) => setSettings({ ...settings, alert_tiered_rare_min: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '12px' }}>สีตัวอักษร</label>
                    <div className="settings-color-input-wrap">
                      <input
                        type="color"
                        value={settings.alert_tiered_rare_color?.startsWith('#') ? settings.alert_tiered_rare_color : '#00c6ff'}
                        onChange={(e) => setSettings({ ...settings, alert_tiered_rare_color: e.target.value })}
                      />
                      <input
                        type="text"
                        className="hex-text"
                        value={settings.alert_tiered_rare_color || '#00c6ff'}
                        onChange={(e) => setSettings({ ...settings, alert_tiered_rare_color: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Epic Tier */}
                <div className="settings-tier-item">
                  <div className="settings-tier-item-head">
                    <span className="settings-tier-badge" style={{ color: settings.alert_tiered_epic_color || '#9333ea' }}>
                      <span className="settings-tier-dot" style={{ background: settings.alert_tiered_epic_color || '#9333ea' }} />
                      <span>ระดับ Epic</span>
                    </span>
                  </div>

                  <div className="form-group" style={{ marginBottom: '10px' }}>
                    <label className="form-label" style={{ fontSize: '12px' }}>ยอดขั้นต่ำ (บาท)</label>
                    <input
                      type="number"
                      className="input-control"
                      min="1"
                      value={settings.alert_tiered_epic_min ?? 200}
                      onChange={(e) => setSettings({ ...settings, alert_tiered_epic_min: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '12px' }}>สีตัวอักษร</label>
                    <div className="settings-color-input-wrap">
                      <input
                        type="color"
                        value={settings.alert_tiered_epic_color?.startsWith('#') ? settings.alert_tiered_epic_color : '#9333ea'}
                        onChange={(e) => setSettings({ ...settings, alert_tiered_epic_color: e.target.value })}
                      />
                      <input
                        type="text"
                        className="hex-text"
                        value={settings.alert_tiered_epic_color || '#9333ea'}
                        onChange={(e) => setSettings({ ...settings, alert_tiered_epic_color: e.target.value })}
                      />
                    </div>
                  </div>
                </div>

                {/* Legendary Tier */}
                <div className="settings-tier-item">
                  <div className="settings-tier-item-head">
                    <span className="settings-tier-badge" style={{ color: settings.alert_tiered_legendary_color || '#ea580c' }}>
                      <span className="settings-tier-dot" style={{ background: settings.alert_tiered_legendary_color || '#ea580c' }} />
                      <span>ระดับ Legendary</span>
                    </span>
                  </div>

                  <div className="form-group" style={{ marginBottom: '10px' }}>
                    <label className="form-label" style={{ fontSize: '12px' }}>ยอดขั้นต่ำ (บาท)</label>
                    <input
                      type="number"
                      className="input-control"
                      min="1"
                      value={settings.alert_tiered_legendary_min ?? 500}
                      onChange={(e) => setSettings({ ...settings, alert_tiered_legendary_min: parseInt(e.target.value) || 0 })}
                    />
                  </div>

                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <label className="form-label" style={{ fontSize: '12px' }}>สีตัวอักษร</label>
                    <div className="settings-color-input-wrap">
                      <input
                        type="color"
                        value={settings.alert_tiered_legendary_color?.startsWith('#') ? settings.alert_tiered_legendary_color : '#ea580c'}
                        onChange={(e) => setSettings({ ...settings, alert_tiered_legendary_color: e.target.value })}
                      />
                      <input
                        type="text"
                        className="hex-text"
                        value={settings.alert_tiered_legendary_color || '#ea580c'}
                        onChange={(e) => setSettings({ ...settings, alert_tiered_legendary_color: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 4: PUBLIC DONATE PAGE & PROFILE ================= */}
        {activeTab === 'donatePage' && (
          <div>
            {/* Card: Live Mini Preview */}
            <div className="settings-card">
              <div className="settings-card-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div className="settings-card-icon">
                    <Globe size={18} />
                  </div>
                  <div>
                    <div className="settings-card-title">ตัวอย่างหน้าโดเนทสาธารณะ (Live Preview)</div>
                    <div className="settings-card-desc">
                      แสดงผลโปรไฟล์ รูปแบนเนอร์ และปุ่มโซเชียลตามค่าที่กำลังแก้ไขแบบเรียลไทม์
                    </div>
                  </div>
                </div>
                <a
                  href="/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn secondary sm"
                  style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', textDecoration: 'none' }}
                >
                  <ExternalLink size={14} />
                  <span>เปิดหน้าโดเนทจริง</span>
                </a>
              </div>

              <div
                style={{
                  borderRadius: '16px',
                  overflow: 'hidden',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
                  background: '#0d0f17',
                  color: '#f3f4f6'
                }}
              >
                {/* Hero Banner */}
                <div
                  style={{
                    position: 'relative',
                    height: '132px',
                    background: 'radial-gradient(ellipse at 65% 35%, #5b2140, transparent 65%), #1b1322',
                    overflow: 'hidden'
                  }}
                >
                  {donatePreviewProfile.heroUrl && (
                    <img
                      src={donatePreviewProfile.heroUrl}
                      alt=""
                      style={{
                        width: '100%',
                        height: '100%',
                        objectFit: 'cover',
                        objectPosition: heroPositionToObjectPosition(donatePreviewProfile.heroPosition),
                        display: 'block'
                      }}
                    />
                  )}
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(180deg, rgba(13, 15, 23, 0.12) 0%, #0d0f17 100%)'
                    }}
                  />
                </div>

                {/* 2-Column Donate Page Preview Layout */}
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'minmax(200px, 240px) minmax(0, 1fr)',
                    gap: '14px',
                    padding: '0 18px 18px',
                    marginTop: '-34px',
                    position: 'relative'
                  }}
                >
                  {/* Left Column: Profile + Stats + Guide */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', minWidth: 0 }}>
                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '14px',
                        background: '#161822',
                        border: '1px solid rgba(255, 255, 255, 0.08)'
                      }}
                    >
                      <div
                        style={{
                          width: '54px',
                          height: '54px',
                          borderRadius: '14px',
                          overflow: 'hidden',
                          border: '2px solid rgba(255,255,255,0.12)',
                          background: '#222536',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          fontWeight: 700,
                          fontSize: '20px',
                          marginBottom: '10px'
                        }}
                      >
                        {donatePreviewProfile.avatarUrl ? (
                          <img
                            src={donatePreviewProfile.avatarUrl}
                            alt={donatePreviewProfile.name}
                            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                          />
                        ) : (
                          <span>{donatePreviewProfile.name.charAt(0).toUpperCase()}</span>
                        )}
                      </div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: '#fff', lineHeight: 1.25 }}>
                        {donatePreviewProfile.name}
                      </div>
                      {donatePreviewProfile.handle && (
                        <div style={{ fontSize: '11.5px', color: 'rgba(255,255,255,0.55)', marginTop: '2px' }}>
                          {donatePreviewProfile.handle}
                        </div>
                      )}
                      {donatePreviewProfile.bio && (
                        <p
                          style={{
                            margin: '8px 0 0',
                            fontSize: '11.5px',
                            lineHeight: 1.5,
                            color: 'rgba(255,255,255,0.78)',
                            whiteSpace: 'pre-line'
                          }}
                        >
                          {donatePreviewProfile.bio}
                        </p>
                      )}
                      {donatePreviewProfile.socialLinks.length > 0 && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '10px' }}>
                          {donatePreviewProfile.socialLinks.map((item) => (
                            <span
                              key={item.key}
                              title={item.label}
                              style={{
                                width: '26px',
                                height: '26px',
                                borderRadius: '8px',
                                display: 'inline-flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: 'rgba(255,255,255,0.06)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                color: '#e5e7eb'
                              }}
                            >
                              <SocialPlatformIcon platform={item.platform} size={13} />
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {(donatePreviewProfile.showGoal || donatePreviewProfile.showRanking) && (
                      <div
                        style={{
                          padding: '12px 14px',
                          borderRadius: '14px',
                          background: '#161822',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          display: 'flex',
                          flexDirection: 'column',
                          gap: '10px'
                        }}
                      >
                        {donatePreviewProfile.showGoal && (
                          <div>
                            <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#fff' }}>เป้าหมายโดเนท</div>
                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.65)', marginTop: '4px' }}>
                              <strong style={{ color: '#fff' }}>฿750</strong> / ฿1,000
                            </div>
                            <div style={{ height: '6px', borderRadius: '999px', background: 'rgba(255,255,255,0.08)', marginTop: '6px', overflow: 'hidden' }}>
                              <div style={{ width: '75%', height: '100%', borderRadius: '999px', background: donatePreviewProfile.accentColor }} />
                            </div>
                          </div>
                        )}
                        {donatePreviewProfile.showRanking && (
                          <div style={{ borderTop: donatePreviewProfile.showGoal ? '1px solid rgba(255,255,255,0.07)' : 'none', paddingTop: donatePreviewProfile.showGoal ? '10px' : 0 }}>
                            <div style={{ fontSize: '11.5px', fontWeight: 600, color: '#fff' }}>อันดับโดเนทสะสม</div>
                            <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.62)', marginTop: '5px', display: 'flex', justifyContent: 'space-between' }}>
                              <span>1. Somchai</span>
                              <strong style={{ color: '#fff' }}>฿500</strong>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {donatePreviewProfile.showGuide && (
                      <div
                        style={{
                          padding: '10px 14px',
                          borderRadius: '14px',
                          background: '#161822',
                          border: '1px solid rgba(255, 255, 255, 0.08)',
                          fontSize: '11px',
                          color: 'rgba(255,255,255,0.65)'
                        }}
                      >
                        <strong style={{ color: '#fff', display: 'block', marginBottom: '2px' }}>วิธีโดเนท</strong>
                        1. กรอกข้อมูล · 2. โอนผ่าน QR · 3. แนบสลิป
                      </div>
                    )}
                  </div>

                  {/* Right Column: Donate Form Preview */}
                  <div
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      background: '#161822',
                      border: '1px solid rgba(255, 255, 255, 0.08)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '12px',
                      minWidth: 0
                    }}
                  >
                    <div>
                      <div style={{ fontSize: '15px', fontWeight: 700, color: '#fff' }}>
                        {donatePreviewProfile.formTitle || `โดเนทให้ ${donatePreviewProfile.name}`}
                      </div>
                      {donatePreviewProfile.showSteps && (
                        <div style={{ display: 'flex', gap: '6px', marginTop: '8px', flexWrap: 'wrap' }}>
                          {['1 ข้อมูล & ยอด', '2 โอนผ่าน QR', '3 ยืนยันสลิป'].map((step, idx) => (
                            <span
                              key={step}
                              style={{
                                fontSize: '10.5px',
                                padding: '3px 9px',
                                borderRadius: '999px',
                                border: `1px solid ${idx === 0 ? donatePreviewProfile.accentColor : 'rgba(255,255,255,0.1)'}`,
                                background: idx === 0 ? `${donatePreviewProfile.accentColor}22` : 'rgba(255,255,255,0.03)',
                                color: idx === 0 ? '#fff' : 'rgba(255,255,255,0.55)',
                                fontWeight: 600
                              }}
                            >
                              {step}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                      <div style={{ height: '30px', borderRadius: '8px', background: '#10121a', border: '1px solid rgba(255,255,255,0.08)', padding: '0 10px', display: 'flex', alignItems: 'center', fontSize: '11px', color: 'rgba(255,255,255,0.38)' }}>
                        ชื่อที่ต้องการแสดงบนสตรีม
                      </div>
                      <div style={{ height: '46px', borderRadius: '8px', background: '#10121a', border: '1px solid rgba(255,255,255,0.08)', padding: '8px 10px', fontSize: '11px', color: 'rgba(255,255,255,0.38)' }}>
                        เขียนข้อความถึงสตรีมเมอร์
                      </div>
                    </div>

                    <div>
                      <div style={{ fontSize: '11px', color: 'rgba(255,255,255,0.72)', marginBottom: '6px', fontWeight: 600 }}>จำนวนเงินด่วน</div>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {donatePreviewProfile.quickAmounts.map((amt, idx) => (
                          <span
                            key={amt}
                            style={{
                              padding: '5px 10px',
                              borderRadius: '8px',
                              fontSize: '11.5px',
                              fontWeight: 600,
                              border: `1px solid ${idx === 0 ? donatePreviewProfile.accentColor : 'rgba(255,255,255,0.1)'}`,
                              background: idx === 0 ? `${donatePreviewProfile.accentColor}26` : '#10121a',
                              color: '#fff'
                            }}
                          >
                            ฿{amt}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div
                      style={{
                        marginTop: 'auto',
                        padding: '10px 14px',
                        borderRadius: '10px',
                        background: donatePreviewProfile.accentColor,
                        color: '#fff',
                        fontSize: '12.5px',
                        fontWeight: 700,
                        textAlign: 'center'
                      }}
                    >
                      สร้าง QR พร้อมเพย์ ฿{donatePreviewProfile.quickAmounts[0] ?? 5}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Card: Donate Page Theme, Quick Amounts & Visibility */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <Palette size={18} />
                </div>
                <div>
                  <div className="settings-card-title">ปรับแต่งสีธีม ยอดเงินด่วน และองค์ประกอบหน้าโดเนท</div>
                  <div className="settings-card-desc">
                    กำหนดสีหลักของปุ่ม/ขอบ, ตำแหน่งครอปแบนเนอร์, หัวข้อฟอร์ม, ยอดเงินด่วน และเลือกเปิด-ปิดบล็อกที่ต้องการแสดงบนหน้า /
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="settingDonateAccentColor">
                    สีธีมหลัก (Accent Color)
                  </label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <input
                      type="color"
                      aria-label="เลือกสีธีมหลักหน้าโดเนท"
                      value={donatePreviewProfile.accentColor}
                      onChange={(e) =>
                        setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.accentColor]: e.target.value })
                      }
                      style={{ width: '42px', height: '40px', padding: '2px', borderRadius: '8px', border: '1px solid var(--border)', background: 'transparent', cursor: 'pointer' }}
                    />
                    <input
                      type="text"
                      id="settingDonateAccentColor"
                      className="input-control"
                      style={{ flex: 1 }}
                      placeholder={DONATE_PAGE_DEFAULTS.accentColor}
                      value={settings[DONATE_PAGE_SETTING_KEYS.accentColor] ?? DONATE_PAGE_DEFAULTS.accentColor}
                      onChange={(e) =>
                        setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.accentColor]: e.target.value })
                      }
                    />
                  </div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                    {DONATE_PAGE_ACCENT_PRESETS.map((preset) => (
                      <button
                        key={preset.color}
                        type="button"
                        className="btn secondary sm"
                        onClick={() =>
                          setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.accentColor]: preset.color })
                        }
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '5px', padding: '4px 9px', fontSize: '12px' }}
                      >
                        <span style={{ width: '10px', height: '10px', borderRadius: '50%', background: preset.color }} />
                        <span>{preset.name}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="settingDonateFormTitle">
                    หัวข้อฟอร์มโดเนท (เว้นว่างเพื่อใช้ &ldquo;โดเนทให้ ชื่อสตรีมเมอร์&rdquo;)
                  </label>
                  <input
                    type="text"
                    id="settingDonateFormTitle"
                    className="input-control"
                    maxLength={80}
                    placeholder={`โดเนทให้ ${donatePreviewProfile.name}`}
                    value={settings[DONATE_PAGE_SETTING_KEYS.formTitle] ?? ''}
                    onChange={(e) =>
                      setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.formTitle]: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="settingDonateQuickAmounts">
                    ปุ่มยอดเงินด่วน (คั่นด้วยลูกน้ำ สูงสุด 8 ปุ่ม)
                  </label>
                  <input
                    type="text"
                    id="settingDonateQuickAmounts"
                    className="input-control"
                    placeholder={DONATE_PAGE_DEFAULTS.quickAmounts}
                    value={settings[DONATE_PAGE_SETTING_KEYS.quickAmounts] ?? DONATE_PAGE_DEFAULTS.quickAmounts}
                    onChange={(e) =>
                      setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.quickAmounts]: e.target.value })
                    }
                  />
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                    {donatePreviewProfile.quickAmounts.map((amt) => (
                      <span
                        key={amt}
                        style={{ fontSize: '12px', padding: '2px 8px', borderRadius: '6px', background: 'var(--bg-subtle)', border: '1px solid var(--border)', color: 'var(--text-main)' }}
                      >
                        ฿{amt}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">ตำแหน่งครอปภาพแบนเนอร์ (Hero Position)</label>
                  <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    {([
                      { id: 'top', label: 'ชิดบน (Top)' },
                      { id: 'center', label: 'กึ่งกลาง (Center)' },
                      { id: 'bottom', label: 'ชิดล่าง (Bottom)' }
                    ] as const).map((pos) => (
                      <button
                        key={pos.id}
                        type="button"
                        className={`btn sm ${donatePreviewProfile.heroPosition === pos.id ? 'primary' : 'secondary'}`}
                        onClick={() =>
                          setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.heroPosition]: pos.id })
                        }
                      >
                        {pos.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ borderTop: '1px solid var(--border)', paddingTop: '14px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '13px', fontWeight: 700, marginBottom: '10px', color: 'var(--text-main)' }}>
                  <LayoutGrid size={15} />
                  <span>เลือกส่วนที่แสดงบนหน้าโดเนทสาธารณะ</span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
                  {([
                    { key: DONATE_PAGE_SETTING_KEYS.showGoal, checked: donatePreviewProfile.showGoal, label: 'แสดงการ์ดเป้าหมายโดเนท' },
                    { key: DONATE_PAGE_SETTING_KEYS.showRanking, checked: donatePreviewProfile.showRanking, label: 'แสดงอันดับโดเนทสะสม' },
                    { key: DONATE_PAGE_SETTING_KEYS.showGuide, checked: donatePreviewProfile.showGuide, label: 'แสดงกล่องวิธีโดเนท' },
                    { key: DONATE_PAGE_SETTING_KEYS.showSteps, checked: donatePreviewProfile.showSteps, label: 'แสดงแถบขั้นตอน 3 ขั้น' },
                  ] as const).map((toggle) => (
                    <label
                      key={toggle.key}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: '10px',
                        padding: '10px 12px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-subtle)',
                        fontSize: '13px',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      <span>{toggle.label}</span>
                      <input
                        type="checkbox"
                        checked={toggle.checked}
                        onChange={(e) =>
                          setSettings({ ...settings, [toggle.key]: e.target.checked ? 'true' : 'false' })
                        }
                      />
                    </label>
                  ))}
                </div>
              </div>
            </div>

            {/* Card: Profile Info */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <Sparkles size={18} />
                </div>
                <div>
                  <div className="settings-card-title">ข้อมูลโปรไฟล์สตรีมเมอร์</div>
                  <div className="settings-card-desc">
                    ชื่อที่แสดงจะอัปเดตทั้งโปรไฟล์ หัวข้อฟอร์ม ใบเสร็จ ท้ายเว็บ และชื่อแท็บเบราว์เซอร์
                  </div>
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label className="form-label" htmlFor="settingDonateName">
                    ชื่อสตรีมเมอร์ / ชื่อที่แสดง (สูงสุด 60 ตัวอักษร)
                  </label>
                  <input
                    type="text"
                    id="settingDonateName"
                    className="input-control"
                    maxLength={60}
                    placeholder={DONATE_PAGE_DEFAULTS.name}
                    value={settings[DONATE_PAGE_SETTING_KEYS.name] ?? ''}
                    onChange={(e) =>
                      setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.name]: e.target.value })
                    }
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" htmlFor="settingDonateHandle">
                    Handle / ชื่อบัญชี (เว้นว่างเพื่อซ่อน)
                  </label>
                  <input
                    type="text"
                    id="settingDonateHandle"
                    className="input-control"
                    maxLength={60}
                    placeholder={DONATE_PAGE_DEFAULTS.handle}
                    value={settings[DONATE_PAGE_SETTING_KEYS.handle] ?? ''}
                    onChange={(e) =>
                      setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.handle]: e.target.value })
                    }
                  />
                </div>
              </div>

              <div className="form-group" style={{ marginBottom: 0 }}>
                <label className="form-label" htmlFor="settingDonateBio">
                  ข้อความแนะนำตัว (Bio — รองรับขึ้นบรรทัดใหม่ สูงสุด 300 ตัวอักษร เว้นว่างเพื่อซ่อน)
                </label>
                <textarea
                  id="settingDonateBio"
                  className="input-control"
                  rows={3}
                  maxLength={300}
                  placeholder={DONATE_PAGE_DEFAULTS.bio}
                  value={settings[DONATE_PAGE_SETTING_KEYS.bio] ?? ''}
                  onChange={(e) =>
                    setSettings({ ...settings, [DONATE_PAGE_SETTING_KEYS.bio]: e.target.value })
                  }
                />
                <div className="text-muted" style={{ fontSize: '12px', marginTop: '6px' }}>
                  {(settings[DONATE_PAGE_SETTING_KEYS.bio] ?? '').length}/300 ตัวอักษร
                </div>
              </div>
            </div>

            {/* Card: Avatar & Hero Images */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <ImageIcon size={18} />
                </div>
                <div>
                  <div className="settings-card-title">รูปโปรไฟล์และแบนเนอร์พื้นหลัง</div>
                  <div className="settings-card-desc">
                    อัปโหลดภาพใหม่หรือวาง URL รูปภาพ (รองรับ .png, .jpg, .jpeg, .webp, .gif ขนาดไม่เกิน 25MB)
                  </div>
                </div>
              </div>

              <div className="form-row" style={{ marginBottom: 0 }}>
                {([
                  {
                    target: 'avatar' as const,
                    settingKey: DONATE_PAGE_SETTING_KEYS.avatarUrl,
                    defaultValue: DONATE_PAGE_DEFAULTS.avatarUrl,
                    inputId: 'settingDonateAvatarUrl',
                    uploadId: 'donateAvatarUploadInput',
                    label: 'รูปโปรไฟล์ (Avatar)',
                    placeholder: '/avatar.png หรือ https://...'
                  },
                  {
                    target: 'hero' as const,
                    settingKey: DONATE_PAGE_SETTING_KEYS.heroUrl,
                    defaultValue: DONATE_PAGE_DEFAULTS.heroUrl,
                    inputId: 'settingDonateHeroUrl',
                    uploadId: 'donateHeroUploadInput',
                    label: 'ภาพแบนเนอร์พื้นหลัง (Hero Banner — ล้างค่าเพื่อใช้พื้นหลังทึบ)',
                    placeholder: 'https://...'
                  }
                ]).map((imgField) => {
                  const currentUrl = (settings[imgField.settingKey] ?? '').trim();
                  const previewUrl = imgField.target === 'avatar'
                    ? donatePreviewProfile.avatarUrl
                    : donatePreviewProfile.heroUrl;

                  return (
                    <div
                      key={imgField.target}
                      className="form-group"
                      style={{
                        marginBottom: 0,
                        padding: '16px',
                        borderRadius: '14px',
                        border: '1px solid var(--border)',
                        background: 'var(--bg-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px'
                      }}
                    >
                      <label className="form-label" htmlFor={imgField.inputId} style={{ marginBottom: 0 }}>
                        {imgField.label}
                      </label>

                      {/* Mini Thumbnail Preview */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        {imgField.target === 'avatar' ? (
                          <div
                            style={{
                              width: '60px',
                              height: '60px',
                              borderRadius: '14px',
                              overflow: 'hidden',
                              border: '1px solid var(--border)',
                              background: 'var(--bg-panel)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              flexShrink: 0,
                              color: 'var(--text-muted)',
                              fontWeight: 700,
                              fontSize: '20px'
                            }}
                          >
                            {previewUrl ? (
                              <img src={previewUrl} alt="ตัวอย่างรูปโปรไฟล์" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                            ) : (
                              <span>{donatePreviewProfile.name.charAt(0).toUpperCase()}</span>
                            )}
                          </div>
                        ) : (
                          <div
                            style={{
                              width: '100%',
                              height: '68px',
                              borderRadius: '10px',
                              overflow: 'hidden',
                              border: '1px solid var(--border)',
                              background: previewUrl
                                ? `url("${previewUrl}") center/cover no-repeat`
                                : 'linear-gradient(135deg, #1d2438 0%, #0f1118 100%)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              color: 'rgba(255,255,255,0.6)',
                              fontSize: '12px'
                            }}
                          >
                            {!previewUrl && <span>ไม่มีแบนเนอร์ (ใช้พื้นหลังทึบ)</span>}
                          </div>
                        )}
                      </div>

                      <input
                        type="text"
                        id={imgField.inputId}
                        className="input-control"
                        placeholder={imgField.placeholder}
                        value={settings[imgField.settingKey] ?? ''}
                        onChange={(e) =>
                          setSettings({ ...settings, [imgField.settingKey]: e.target.value })
                        }
                      />

                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <label
                          htmlFor={imgField.uploadId}
                          className="btn primary sm"
                          style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '6px',
                            cursor: uploadingImage === imgField.target ? 'wait' : 'pointer',
                            marginBottom: 0
                          }}
                        >
                          {uploadingImage === imgField.target ? (
                            <Loader2 size={14} className="spinner" />
                          ) : (
                            <UploadCloud size={14} />
                          )}
                          <span>{uploadingImage === imgField.target ? 'กำลังอัปโหลด...' : 'อัปโหลดรูปภาพ'}</span>
                        </label>
                        <input
                          id={imgField.uploadId}
                          type="file"
                          accept=".png,.jpg,.jpeg,.webp,.gif,image/png,image/jpeg,image/webp,image/gif"
                          style={{ display: 'none' }}
                          disabled={uploadingImage !== null}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleDonateImageUpload(imgField.target, file);
                              e.target.value = '';
                            }
                          }}
                        />
                        <button
                          type="button"
                          className="btn secondary sm"
                          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                          onClick={() =>
                            setSettings({ ...settings, [imgField.settingKey]: imgField.defaultValue })
                          }
                        >
                          <RotateCcw size={14} />
                          <span>คืนค่าเริ่มต้น</span>
                        </button>
                        {currentUrl && (
                          <button
                            type="button"
                            className="btn secondary sm"
                            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                            onClick={() =>
                              setSettings({ ...settings, [imgField.settingKey]: '' })
                            }
                            title="ล้างรูปภาพ"
                          >
                            <Trash2 size={14} />
                            <span>ล้างรูป</span>
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Card: Social Links */}
            <div className="settings-card">
              <div className="settings-card-header">
                <div className="settings-card-icon">
                  <ExternalLink size={18} />
                </div>
                <div>
                  <div className="settings-card-title">ลิงก์โซเชียลมีเดีย (สูงสุด 5 ช่อง)</div>
                  <div className="settings-card-desc">
                    ช่องที่ใส่ URL (http:// หรือ https://) จะแสดงเป็นไอคอนใต้ข้อความแนะนำตัว ช่องที่เว้นว่างจะถูกซ่อนอัตโนมัติ
                  </div>
                </div>
              </div>

              <div className="form-row" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', marginBottom: 0 }}>
                {SOCIAL_LINK_FIELDS.map((field) => {
                  const val = settings[field.settingKey] ?? '';
                  return (
                    <div key={field.settingKey} className="form-group" style={{ marginBottom: 0 }}>
                      <label
                        className="form-label"
                        htmlFor={field.id}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
                      >
                        <SocialPlatformIcon platform={field.platform} size={14} />
                        <span>{field.label}</span>
                      </label>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <input
                          type="url"
                          id={field.id}
                          className="input-control"
                          style={{ flex: 1 }}
                          placeholder={field.placeholder}
                          value={val}
                          onChange={(e) =>
                            setSettings({ ...settings, [field.settingKey]: e.target.value })
                          }
                        />
                        {val.trim() !== '' && (
                          <button
                            type="button"
                            className="btn secondary sm"
                            onClick={() => setSettings({ ...settings, [field.settingKey]: '' })}
                            aria-label={`ล้างลิงก์ ${field.label}`}
                            title="ล้างลิงก์"
                            style={{ width: '36px', height: '36px', padding: 0, flexShrink: 0, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
                          >
                            <X size={14} />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Bottom Save Bar */}
        <div className="settings-bottom-bar">
          <button
            type="submit"
            className="btn"
            disabled={isSaving}
          >
            {isSaving ? <Loader2 size={16} className="spinner" /> : <Save size={16} />}
            <span>{isSaving ? 'กำลังบันทึกการตั้งค่า...' : 'บันทึกการตั้งค่าทั้งหมด'}</span>
          </button>
        </div>

        {/* Sticky Unsaved Changes Bar */}
        {savedSettings !== null && JSON.stringify(settings) !== JSON.stringify(savedSettings) && (
          <div className="settings-sticky-save-bar" role="status" aria-live="polite">
            <span className="settings-sticky-save-text">มีการแก้ไขที่ยังไม่ได้บันทึก</span>
            <div className="settings-sticky-save-actions">
              <button
                type="button"
                className="btn secondary sm"
                disabled={isSaving}
                onClick={() => setSettings(savedSettings)}
              >
                <RotateCcw size={14} />
                <span>คืนค่าเดิม</span>
              </button>
              <button
                type="submit"
                className="btn primary sm"
                disabled={isSaving}
              >
                {isSaving ? <Loader2 size={14} className="spinner" /> : <Save size={14} />}
                <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกตอนนี้'}</span>
              </button>
            </div>
          </div>
        )}
      </form>
    </div>
  );
}

function SettingsSkeleton() {
  return (
    <div aria-hidden="true">
      {/* Top Header Bar Skeleton */}
      <div className="settings-page-header" style={{ marginBottom: '24px' }}>
        <div>
          <Skeleton width="160px" height="26px" style={{ marginBottom: '8px' }} />
          <Skeleton width="340px" height="14px" />
        </div>
        <Skeleton width="140px" height="40px" radius="8px" />
      </div>

      {/* Tabs Skeleton */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        <Skeleton width="180px" height="42px" radius="8px" />
        <Skeleton width="190px" height="42px" radius="8px" />
        <Skeleton width="210px" height="42px" radius="8px" />
      </div>

      {/* Settings Panel Skeleton */}
      <div className="panel" style={{ padding: '28px' }}>
        <div style={{ marginBottom: '24px' }}>
          <Skeleton width="220px" height="20px" style={{ marginBottom: '8px' }} />
          <Skeleton width="320px" height="14px" />
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px', marginBottom: '28px' }}>
          <div>
            <Skeleton width="120px" height="14px" style={{ marginBottom: '8px' }} />
            <Skeleton width="100%" height="42px" radius="8px" />
          </div>
          <div>
            <Skeleton width="130px" height="14px" style={{ marginBottom: '8px' }} />
            <Skeleton width="100%" height="42px" radius="8px" />
          </div>
          <div>
            <Skeleton width="140px" height="14px" style={{ marginBottom: '8px' }} />
            <Skeleton width="100%" height="42px" radius="8px" />
          </div>
          <div>
            <Skeleton width="110px" height="14px" style={{ marginBottom: '8px' }} />
            <Skeleton width="100%" height="42px" radius="8px" />
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '24px' }}>
          <Skeleton width="180px" height="20px" style={{ marginBottom: '12px' }} />
          <Skeleton width="100%" height="90px" radius="10px" />
        </div>
      </div>
    </div>
  );
}
