import { describe, expect, it, vi } from 'vitest';
import { lienWa, messageEnvoi, messageRelance, partager, telephoneWa } from '../src/envoi/whatsapp';
import { ARTISAN, devisExemple } from '../src/donnees/exemple';

const [d] = devisExemple(['DV-2026-0001', 'DV-2026-0002', 'DV-2026-0003', 'DV-2026-0004', 'DV-2026-0005'], new Date('2026-12-05T12:00:00Z'));

describe('telephoneWa', () => {
  it('numéros marocains écrits de toutes les façons', () => {
    expect(telephoneWa('06 12 34 56 78')).toBe('212612345678');
    expect(telephoneWa('+212612345678')).toBe('212612345678');
    expect(telephoneWa('0612-34-56-78')).toBe('212612345678');
    expect(telephoneWa('00212 6 12 34 56 78')).toBe('212612345678');
    expect(telephoneWa('+212 661 23 45 67')).toBe('212661234567');
    expect(telephoneWa('05 37 00 00 00')).toBe('212537000000');
  });
  it('vide ou incomplet : pas de destinataire', () => {
    expect(telephoneWa('')).toBeNull();
    expect(telephoneWa('0612')).toBeNull();
    expect(telephoneWa('abc')).toBeNull();
  });
});

describe('messages', () => {
  it('envoi : numéro, TTC formaté, validité, nom du client et de l\'artisan', () => {
    const m = messageEnvoi(d, ARTISAN);
    expect(m).toContain('DV-2026-0001');
    expect(m).toContain('5 700,00 DH TTC');
    expect(m).toContain('30 jours');
    expect(m).toContain('Mme Fatima Alaoui');
    expect(m).toContain(ARTISAN.raison);
    expect(m).not.toMatch(/[{}]/);
  });
  it('relance : rappelle la date d\'envoi ; J7 plus insistant que J3', () => {
    const r3 = messageRelance(d, ARTISAN, 'J3');
    expect(r3).toContain('DV-2026-0001');
    expect(r3).toContain('01/12/2026');
    expect(r3).not.toMatch(/[{}]/);
    expect(messageRelance(d, ARTISAN, 'J7')).not.toBe(r3);
  });
});

describe('lienWa', () => {
  it('avec et sans destinataire, texte encodé', () => {
    expect(lienWa('212612345678', 'Bonjour à vous')).toBe('https://wa.me/212612345678?text=Bonjour%20%C3%A0%20vous');
    expect(lienWa(null, 'a&b')).toBe('https://wa.me/?text=a%26b');
  });
});

describe('partager', () => {
  const pdf = new Uint8Array([37, 80, 68, 70]);
  it('Web Share avec le fichier quand le téléphone sait faire', async () => {
    const share = vi.fn().mockResolvedValue(undefined);
    const nav = { canShare: () => true, share };
    expect(await partager(pdf, 'DV-2026-0001.pdf', 'texte', null, { navigateur: nav as never })).toBe('partage');
    expect(share.mock.calls[0][0].files[0].name).toBe('DV-2026-0001.pdf');
    expect(share.mock.calls[0][0].text).toBe('texte');
  });
  it('sinon : téléchargement du PDF puis WhatsApp avec le texte', async () => {
    const telecharger = vi.fn(), ouvrir = vi.fn();
    const r = await partager(pdf, 'DV-2026-0001.pdf', 'texte', '212612345678', { navigateur: {} as never, telecharger, ouvrir });
    expect(r).toBe('repli');
    expect(telecharger).toHaveBeenCalledWith(pdf, 'DV-2026-0001.pdf');
    expect(ouvrir).toHaveBeenCalledWith('https://wa.me/212612345678?text=texte');
  });
  it('l\'artisan qui annule le partage : ni erreur ni repli', async () => {
    const nav = { canShare: () => true, share: vi.fn().mockRejectedValue(Object.assign(new Error('x'), { name: 'AbortError' })) };
    expect(await partager(pdf, 'a.pdf', 't', null, { navigateur: nav as never })).toBe('annule');
  });
});
