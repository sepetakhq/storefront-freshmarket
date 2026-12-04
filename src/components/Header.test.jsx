import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

const config = { brand: { nav: [] } };
vi.mock('@sepetakhq/storefront-kit/config/ConfigProvider', () => ({ useConfig: () => config }));
vi.mock('@sepetakhq/storefront-kit/cart/CartProvider', () => ({ useCart: () => ({ count: 0 }) }));
vi.mock('@sepetakhq/storefront-kit/cart/useCartLines', () => ({ useCartLines: () => ({ subtotal: 0, isLoading: false }) }));
const rentals = { data: undefined };
vi.mock('@sepetakhq/storefront-kit/hooks/queries', () => ({
  useCategories: () => ({ data: [] }),
  useRentals: () => rentals,
}));

const { default: Header, MobileDrawer } = await import('./Header.jsx');

afterEach(cleanup);

const ITEMS = [{ name: 'Kamera', book_url: 'https://pesan.test/toko/sewa?p=kamera' }];

function setup({ items, sections = {}, onClose = () => {}, at = '/' } = {}) {
  config.brand = { nav: [{ path: '/katalog', label: 'Belanja' }], sections, wordmark_primary: 'Toko', wordmark_accent: 'Contoh' };
  config.copy = (s) => s;
  rentals.data = items && { book_url: 'https://pesan.test/toko/sewa', items };
  return render(
    <MemoryRouter initialEntries={[at]}>
      <Header menuOpen={false} onToggleMenu={() => {}} onNavigate={() => {}} />
      <MobileDrawer open onClose={onClose} />
    </MemoryRouter>,
  );
}

describe('Header rentals link', () => {
  it('marks itself as the current page on /sewa, in the nav and the drawer', () => {
    setup({ items: ITEMS, at: '/sewa' });
    const nav = within(screen.getByRole('navigation', { name: 'Navigasi utama' })).getByRole('link', { name: 'Disewakan' });
    expect(nav.getAttribute('aria-current')).toBe('page');
    expect(nav.style.color).toBe('var(--fm-green)');
    const drawer = within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Disewakan' });
    expect(drawer.getAttribute('aria-current')).toBe('page');
  });

  it('is absent while nothing is for rent, or the list has not loaded', () => {
    setup({ items: [] });
    expect(screen.queryByRole('link', { name: 'Disewakan' })).toBeNull();
    cleanup();
    setup();
    expect(screen.queryByRole('link', { name: 'Disewakan' })).toBeNull();
  });

  it("opens the booking page from the nav and the drawer, in the shop's words", () => {
    const onClose = vi.fn();
    setup({ items: ITEMS, onClose });
    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
    expect(within(nav).getByRole('link', { name: 'Disewakan' }).getAttribute('href')).toBe('/sewa');
    const drawer = within(screen.getByRole('dialog', { name: 'Menu' })).getByRole('link', { name: 'Disewakan' });
    expect(drawer.getAttribute('href')).toBe('/sewa');
    // Already home, only the hash changes: the drawer still closes.
    fireEvent.click(drawer);
    expect(onClose).toHaveBeenCalled();
    cleanup();
    setup({ items: ITEMS, sections: { rentals_title: 'Sewa alat' } });
    expect(screen.getAllByRole('link', { name: 'Sewa alat' })).toHaveLength(2);
  });

  // The heading can be 80 characters; in the desktop bar it stays one line.
  it('keeps a long heading to one cut-short line in the desktop menu', () => {
    const long = 'Koleksi Busana Pesta dan Kebaya yang Bisa Anda Sewa untuk Acara Spesial';
    setup({ items: ITEMS, sections: { rentals_title: long } });

    const nav = screen.getByRole('navigation', { name: 'Navigasi utama' });
    const link = nav.querySelector('a[href="/sewa"]');
    expect(link.textContent).toBe(long);
    expect(link.getAttribute('title')).toBe(long);
    expect(link.style.whiteSpace).toBe('nowrap');
    expect(link.style.textOverflow).toBe('ellipsis');
    expect(link.style.maxWidth).toBe('180px');
  });
});
