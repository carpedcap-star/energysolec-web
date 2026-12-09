import { describe, expect, it } from 'vitest';
import type { Project } from '../data/types';
import { photoPicker, photoPool } from './visuals';

const p = (slug: string, over: Partial<Project> = {}): Project => ({
  id: slug, slug, title: slug, client_name: null, segment: 'industrial', industry: null, province: null, city: null, lat: null, lng: null,
  location_authorized: false, capacity_kwp: 100, inverter_kw: null, panel_count: null, installation_type: null, technology: [],
  annual_generation_kwh: null, generation_is_measured: false, annual_savings_usd: null, co2_avoided_t: null, executed_on: null,
  status: 'finalizado', description: null, testimonial: null, testimonial_author: null, cover: `/${slug}/cover.jpg`,
  gallery: [`/${slug}/cover.jpg`, `/${slug}/1.jpg`, `/${slug}/2.jpg`], published: true, featured: false, is_placeholder: false, ...over,
});

describe('fotos de fondo por defecto', () => {
  it('solo proyectos publicados y no provisionales; galería antes que la portada; alterna proyectos', () => {
    const projects = [
      p('a', { capacity_kwp: 50 }), p('b', { capacity_kwp: 900, segment: 'comercial' }),
      p('oculto', { published: false }), p('prov', { is_placeholder: true }), p('solo-portada', { gallery: [], capacity_kwp: 1 }),
    ];
    expect(photoPool(projects)).toEqual(['/b/1.jpg', '/a/1.jpg', '/solo-portada/cover.jpg', '/b/2.jpg', '/a/2.jpg']);
    expect(photoPool(projects, 'comercial')).toEqual(['/b/1.jpg', '/b/2.jpg']);
    expect(photoPool(projects, 'residencial')).toEqual([]);
    // Los destacados van primero.
    expect(photoPool([p('a', { capacity_kwp: 900 }), p('d', { featured: true })])[0]).toBe('/d/1.jpg');
  });
  it('reparte sin repetir, respeta la foto cargada y vuelve a empezar al agotarse', () => {
    const take = photoPicker(['/1', '/2']);
    expect(take('/subida.jpg')).toBe('/subida.jpg');
    expect(take()).toBe('/1');
    expect(take(null, ['/1', '/9'])).toBe('/9');
    expect(take()).toBe('/2');
    expect(take()).toMatch(/^\/[12]$/);
    expect(photoPicker([])()).toBeNull();
  });
});
