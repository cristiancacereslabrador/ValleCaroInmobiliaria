'use client';

import { useEffect, useState, type FormEvent } from 'react';
import { AdminGuard } from '../../../components/AdminGuard';
import {
  getBrokerSettings,
  updateBrokerSettings,
  uploadBrokerLogo,
  uploadBrokerPhoto,
  type UpdateBrokerSettingsInput,
} from '../../../lib/api/brokerSettings';
import type { BrokerSettings } from '../../../lib/api/types';
import { ApiError } from '../../../lib/api/client';
import { resolveMediaUrl } from '../../../lib/config';
import { parseTestimonials, serializeTestimonials, type Testimonial } from '../../../lib/testimonials';
import {
  COLOR_PRESETS,
  DEFAULT_PRIMARY_COLOR,
  DEFAULT_SECONDARY_COLOR,
} from '../../../lib/branding';
import { useAppUi } from '../../../components/AppUiProvider';

function toHexColor(value: string, fallback: string): string {
  return /^#[0-9a-fA-F]{6}$/.test(value.trim()) ? value.trim() : fallback;
}

export default function AdminSettingsPage() {
  return (
    <AdminGuard>
      <BrokerSettingsForm />
    </AdminGuard>
  );
}

function BrokerSettingsForm() {
  const { showToast } = useAppUi();
  const [settings, setSettings] = useState<BrokerSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    getBrokerSettings()
      .then((data) => {
        if (!cancelled) setSettings(data);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : 'No se pudieron cargar los ajustes.');
        }
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  function setField<K extends keyof BrokerSettings>(field: K, value: BrokerSettings[K]) {
    setSettings((prev) => (prev ? { ...prev, [field]: value } : prev));
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (!settings) return;
    setError(null);
    setSuccess(null);
    setIsSaving(true);

    const payload: UpdateBrokerSettingsInput = {
      businessName: settings.businessName,
      slogan: settings.slogan || null,
      advisorName: settings.advisorName || null,
      advisorTitle: settings.advisorTitle || null,
      whatsapp: settings.whatsapp || null,
      phone: settings.phone || null,
      email: settings.email || null,
      instagram: settings.instagram || null,
      facebook: settings.facebook || null,
      tiktok: settings.tiktok || null,
      officeAddress: settings.officeAddress || null,
      primaryColor: settings.primaryColor,
      secondaryColor: settings.secondaryColor,
      mapCenterLat: Number(settings.mapCenterLat),
      mapCenterLng: Number(settings.mapCenterLng),
      mapZoom: Number(settings.mapZoom),
      coverageText: settings.coverageText || null,
      businessHours: settings.businessHours || null,
      footerLegal: settings.footerLegal || null,
      aboutText: settings.aboutText || null,
      testimonials: settings.testimonials || null,
    };

    try {
      const saved = await updateBrokerSettings(payload);
      setSettings(saved);
      setSuccess('Ajustes guardados.');
      showToast('Ajustes del portal guardados.');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudieron guardar los ajustes.');
    } finally {
      setIsSaving(false);
    }
  }

  async function handleAssetUpload(kind: 'logo' | 'photo', file: File | undefined) {
    if (!file) return;
    setError(null);
    setSuccess(null);
    try {
      const saved = kind === 'logo' ? await uploadBrokerLogo(file) : await uploadBrokerPhoto(file);
      setSettings(saved);
      const msg = kind === 'logo' ? 'Logo actualizado.' : 'Foto actualizada.';
      setSuccess(msg);
      showToast(msg);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'No se pudo subir el archivo.');
    }
  }

  if (isLoading) {
    return (
      <main className="page">
        <div className="skeleton" style={{ height: '3rem', width: '40%', marginBottom: '1.5rem' }} />
        <div className="skeleton" style={{ height: '260px', borderRadius: '16px' }} />
      </main>
    );
  }

  if (!settings) {
    return (
      <main className="page">
        <div className="alert alert-error">{error ?? 'No se pudieron cargar los ajustes.'}</div>
      </main>
    );
  }

  return (
    <main className="page">
      <div className="page-header">
        <div>
          <p className="eyebrow" style={{ marginBottom: '0.2rem' }}>
            Personalización del portal
          </p>
          <h1>Ajustes del sitio</h1>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {success && <div className="alert alert-info">{success}</div>}

      <form onSubmit={handleSubmit}>
        <div className="form-section-card">
          <div className="form-section-head">
            <span className="form-section-num">1</span>
            <h2>Identidad y marca</h2>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="businessName">Nombre del portal</label>
              <input
                id="businessName"
                type="text"
                value={settings.businessName}
                onChange={(event) => setField('businessName', event.target.value)}
                required
              />
              <span className="field-hint">
                Evita la palabra «inmobiliaria» si trabajas bajo una franquicia.
              </span>
            </div>
            <div className="field">
              <label htmlFor="slogan">Slogan</label>
              <input
                id="slogan"
                type="text"
                value={settings.slogan ?? ''}
                onChange={(event) => setField('slogan', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="advisorName">Nombre del asesor</label>
              <input
                id="advisorName"
                type="text"
                value={settings.advisorName ?? ''}
                onChange={(event) => setField('advisorName', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="advisorTitle">Cargo</label>
              <input
                id="advisorTitle"
                type="text"
                placeholder="Asesora · Century 21"
                value={settings.advisorTitle ?? ''}
                onChange={(event) => setField('advisorTitle', event.target.value)}
              />
            </div>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="footerLegal">Texto legal del pie</label>
              <input
                id="footerLegal"
                type="text"
                value={settings.footerLegal ?? ''}
                onChange={(event) => setField('footerLegal', event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="form-section-card">
          <div className="form-section-head">
            <span className="form-section-num">2</span>
            <h2>Contacto, oficina y redes</h2>
          </div>
          <div className="form-grid">
            <div className="field">
              <label htmlFor="whatsapp">WhatsApp</label>
              <input
                id="whatsapp"
                type="text"
                placeholder="58412..."
                value={settings.whatsapp ?? ''}
                onChange={(event) => setField('whatsapp', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="phone">Teléfono</label>
              <input
                id="phone"
                type="text"
                value={settings.phone ?? ''}
                onChange={(event) => setField('phone', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="email">Correo electrónico</label>
              <input
                id="email"
                type="email"
                value={settings.email ?? ''}
                onChange={(event) => setField('email', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="officeAddress">Dirección de oficina</label>
              <input
                id="officeAddress"
                type="text"
                value={settings.officeAddress ?? ''}
                onChange={(event) => setField('officeAddress', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="coverageText">Zona de cobertura</label>
              <input
                id="coverageText"
                type="text"
                value={settings.coverageText ?? ''}
                onChange={(event) => setField('coverageText', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="businessHours">Horario</label>
              <input
                id="businessHours"
                type="text"
                value={settings.businessHours ?? ''}
                onChange={(event) => setField('businessHours', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="instagram">Instagram</label>
              <input
                id="instagram"
                type="text"
                value={settings.instagram ?? ''}
                onChange={(event) => setField('instagram', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="facebook">Facebook</label>
              <input
                id="facebook"
                type="text"
                value={settings.facebook ?? ''}
                onChange={(event) => setField('facebook', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="tiktok">TikTok</label>
              <input
                id="tiktok"
                type="text"
                value={settings.tiktok ?? ''}
                onChange={(event) => setField('tiktok', event.target.value)}
              />
            </div>
          </div>
        </div>

        <div className="form-section-card">
          <div className="form-section-head">
            <span className="form-section-num">3</span>
            <h2>Paleta de colores y mapa</h2>
          </div>
          <div className="form-grid">
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>Paletas predefinidas</label>
              <p className="spinner-text" style={{ margin: '0.2rem 0 0.5rem' }}>
                La paleta recomendada es Dorado y negro. Puedes cambiar los colores en cualquier
                momento sin tocar código.
              </p>
              <div className="color-presets">
                {COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    className={`color-preset${preset.id === 'c21' ? ' is-principal' : ''}`}
                    onClick={() => {
                      setField('primaryColor', preset.primary);
                      setField('secondaryColor', preset.secondary);
                    }}
                  >
                    <span className="color-preset-swatches" aria-hidden="true">
                      <span style={{ background: preset.primary }} />
                      <span style={{ background: preset.secondary }} />
                    </span>
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>
            <div className="field">
              <label htmlFor="primaryColor">Color principal</label>
              <div className="color-field">
                <input
                  aria-label="Selector de color principal"
                  type="color"
                  value={toHexColor(settings.primaryColor, DEFAULT_PRIMARY_COLOR)}
                  onChange={(event) => setField('primaryColor', event.target.value)}
                />
                <input
                  id="primaryColor"
                  type="text"
                  value={settings.primaryColor}
                  onChange={(event) => setField('primaryColor', event.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="secondaryColor">Color secundario</label>
              <div className="color-field">
                <input
                  aria-label="Selector de color secundario"
                  type="color"
                  value={toHexColor(settings.secondaryColor, DEFAULT_SECONDARY_COLOR)}
                  onChange={(event) => setField('secondaryColor', event.target.value)}
                />
                <input
                  id="secondaryColor"
                  type="text"
                  value={settings.secondaryColor}
                  onChange={(event) => setField('secondaryColor', event.target.value)}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="mapCenterLat">Centro del mapa (lat)</label>
              <input
                id="mapCenterLat"
                type="number"
                step="any"
                value={settings.mapCenterLat}
                onChange={(event) => setField('mapCenterLat', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="mapCenterLng">Centro del mapa (lng)</label>
              <input
                id="mapCenterLng"
                type="number"
                step="any"
                value={settings.mapCenterLng}
                onChange={(event) => setField('mapCenterLng', event.target.value)}
              />
            </div>
            <div className="field">
              <label htmlFor="mapZoom">Zoom del mapa</label>
              <input
                id="mapZoom"
                type="number"
                min={1}
                max={20}
                value={settings.mapZoom}
                onChange={(event) => setField('mapZoom', Number(event.target.value))}
              />
            </div>
          </div>
        </div>

        <div className="form-section-card">
          <div className="form-section-head">
            <span className="form-section-num">4</span>
            <h2>Nosotros y testimonios</h2>
          </div>
          <div className="form-grid">
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label htmlFor="aboutText">Texto de presentación</label>
              <textarea
                id="aboutText"
                rows={5}
                value={settings.aboutText ?? ''}
                onChange={(event) => setField('aboutText', event.target.value)}
              />
            </div>
            <TestimonialsFields
              value={settings.testimonials ?? null}
              onChange={(next) => setField('testimonials', next)}
            />
          </div>

          <div className="form-actions">
            <button type="submit" className="btn btn-obsidian" disabled={isSaving}>
              {isSaving ? 'Guardando…' : 'Guardar todos los ajustes'}
            </button>
          </div>
        </div>
      </form>

      <div className="form-section-card">
        <div className="form-section-head">
          <span className="form-section-num">5</span>
          <h2>Logo y foto del asesor</h2>
        </div>
        <div className="form-grid">
          <div className="field">
            <label htmlFor="logo-file">Logo</label>
            {settings.logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolveMediaUrl(settings.logoUrl)} alt="Logo" className="settings-preview" />
            )}
            <input
              id="logo-file"
              type="file"
              accept="image/*"
              onChange={(event) => handleAssetUpload('logo', event.target.files?.[0])}
            />
          </div>
          <div className="field">
            <label htmlFor="photo-file">Foto del asesor</label>
            {settings.photoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={resolveMediaUrl(settings.photoUrl)} alt="Foto" className="settings-preview" />
            )}
            <input
              id="photo-file"
              type="file"
              accept="image/*"
              onChange={(event) => handleAssetUpload('photo', event.target.files?.[0])}
            />
          </div>
        </div>
      </div>
    </main>
  );
}

function TestimonialsFields({
  value,
  onChange,
}: {
  value: string | null;
  onChange: (next: string) => void;
}) {
  const items = padTestimonials(parseTestimonials(value));

  function update(index: number, field: keyof Testimonial, nextValue: string) {
    const next = items.map((item, itemIndex) =>
      itemIndex === index ? { ...item, [field]: nextValue } : item,
    );
    onChange(serializeTestimonials(next));
  }

  return (
    <div className="field" style={{ gridColumn: '1 / -1' }}>
      <label>Testimonios (Portada y Nosotros)</label>
      <div className="testimonial-editor">
        {items.map((item, index) => (
          <div key={index} className="testimonial-editor-row">
            <input
              type="text"
              placeholder="Cita del cliente"
              value={item.quote}
              onChange={(event) => update(index, 'quote', event.target.value)}
            />
            <input
              type="text"
              placeholder="Nombre"
              value={item.author}
              onChange={(event) => update(index, 'author', event.target.value)}
            />
            <input
              type="text"
              placeholder="Urbanización / Zona"
              value={item.place ?? ''}
              onChange={(event) => update(index, 'place', event.target.value)}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

function padTestimonials(items: Testimonial[]): Testimonial[] {
  const padded = items.slice(0, 4);
  while (padded.length < 4) {
    padded.push({ quote: '', author: '', place: '' });
  }
  return padded;
}
