import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import App from './App';
import turkcellLogo from './resources/turkcell-icon.webp';

jest.mock('./components/city', () => ({ startCity: () => () => {} }));

test('hydrates the complete static profile without replacing its content', () => {
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(<App />);

  const profile = within(container);
  const name = profile.getByRole('heading', { name: 'Adnan Çığtekin' });
  const title = profile.getByText('Computer Engineer');
  const history = profile.getByRole('region', { name: 'Work experience' });
  expect(history).not.toHaveClass('career-path-waiting');
  expect(history.children).toHaveLength(7);
  expect(profile.getAllByRole('link')).toHaveLength(2);

  render(<App />, { container, hydrate: true });
  expect(name).toBeInTheDocument();
  expect(title).toBeInTheDocument();
  expect(history).toBeInTheDocument();
});

test('renders work experience on the main page before any scroll event', () => {
  render(<App />);
  const section = screen.getByRole('region', { name: 'Work experience' });
  const latest = within(section.firstElementChild);
  expect(latest.getByText('Turkcell')).toBeVisible();
  expect(latest.getByRole('img')).toHaveAttribute('src', turkcellLogo);
  expect(latest.getByText('Senior Developer')).toBeVisible();
  expect(latest.getByText('Feb 2025-Ongoing')).toBeVisible();
  expect(latest.getByText(/billing infrastructure for Superonline and other Turkcell Group companies/)).toBeVisible();
  const experience = within(section);
  expect(experience.getByText('Ford Otosan')).toBeVisible();
  expect(experience.getByText('Sisal')).toBeVisible();
  expect(experience.getByText('Sep 2023-Jan 2025')).toBeVisible();
});

test('starts the tour at the profile and shows the newest experience first', () => {
  render(<App />);
  const dialog = document.querySelector('dialog');
  dialog.showModal = () => dialog.setAttribute('open', '');
  dialog.close = () => {
    dialog.removeAttribute('open');
    fireEvent(dialog, new Event('close'));
  };
  expect(dialog).not.toHaveAttribute('open');
  fireEvent.click(screen.getByRole('button', { name: 'Explore in 3D' }));
  expect(screen.getByRole('dialog')).toBeVisible();
  const tour = within(dialog);
  const portrait = tour.getByRole('img', { name: 'Adnan Çığtekin' });
  const next = tour.getByRole('button', { name: 'Next stop' });
  fireEvent.click(next);
  expect(portrait).not.toBeInTheDocument();
  expect(tour.getByRole('heading', { name: 'Turkcell' })).toBeVisible();
  const logo = tour.getByRole('img', { name: 'Turkcell logo' });
  expect(logo).toBeVisible();
  expect(logo).toHaveAttribute('src', turkcellLogo);
  expect(tour.getByText('Senior Developer')).toBeVisible();
  expect(tour.getByText('Feb 2025 — Ongoing')).toBeVisible();
  expect(tour.getByText(/billing infrastructure for Superonline/)).toBeVisible();
  fireEvent.click(next);
  expect(tour.getByRole('heading', { name: 'Sisal' })).toBeVisible();
  expect(tour.getByText('Sep 2023 — Jan 2025')).toBeVisible();
  fireEvent.keyDown(dialog, { key: 'ArrowRight' });
  expect(tour.getByRole('heading', { name: 'Kafein' })).toBeVisible();
  fireEvent.click(tour.getByRole('button', { name: '5. Huawei' }));
  expect(tour.getByText('May 2022 — Sep 2022')).toBeVisible();
  const firstRole = screen.getByRole('img', { name: 'Huawei logo' });
  const context = jest.spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({
      drawImage: jest.fn(),
      getImageData: () => ({ data: [200, 20, 0, 255] })
    });
  fireEvent.load(firstRole);
  context.mockRestore();
  const canvas = dialog.querySelector('canvas');
  expect(dialog.style.getPropertyValue('--neon')).toBe('255, 26, 0');
  expect(canvas.dataset.color).toBe('1,0.1,0');
  fireEvent.click(tour.getByRole('button', { name: '6. Huawei' }));
  expect(tour.getByText('March 2020 — April 2022')).toBeVisible();
  // Even consecutive roles sharing a logo should restart the entrance.
  expect(screen.getByRole('img', { name: 'Huawei logo' })).not.toBe(firstRole);
  fireEvent.click(tour.getByRole('button', { name: '2. Turkcell' }));
  fireEvent.keyDown(dialog, { key: 'ArrowLeft' });
  expect(screen.getByRole('img', { name: 'Adnan Çığtekin' })).toBeVisible();
  expect(dialog.style.getPropertyValue('--neon')).toBe('31, 163, 255');
  expect(canvas.dataset.color).toBe('0.12,0.64,1');
  const previous = tour.getByRole('button', { name: 'Previous stop' });
  fireEvent.click(previous);
  expect(tour.getByRole('heading', { name: 'Ford Otosan' })).toBeVisible();
  expect(tour.getByRole('img', { name: 'Ford Otosan logo' })).toBeVisible();
  fireEvent.click(previous);
  expect(tour.getByRole('heading', { name: 'OBSS' })).toBeVisible();
  fireEvent.click(screen.getByText('← Back to site'));
  expect(screen.queryByRole('navigation', { hidden: true })).not.toBeInTheDocument();
  expect(dialog).not.toHaveAttribute('open');
  expect(screen.getByRole('region', { name: 'Work experience' })).toBeVisible();
});

test('slides work cards in sequence once the section enters the viewport', () => {
  const original = window.IntersectionObserver;
  let notify;
  const disconnect = jest.fn();
  window.IntersectionObserver = jest.fn(callback => {
    notify = callback;
    return { observe: jest.fn(), disconnect };
  });
  try {
    render(<App />);
    const section = screen.getByRole('region', { name: 'Work experience' });
    act(() => notify([{ isIntersecting: false }]));
    expect(section).toHaveClass('career-path-waiting');
    act(() => notify([{ isIntersecting: true }]));
    expect(section).toHaveClass('career-path-entered');
    expect(disconnect).toHaveBeenCalledTimes(1);
    Array.from(section.children).forEach((card, index) => {
      expect(card.style.animationDelay).toBe(`${index * 500}ms`);
    });
  } finally {
    window.IntersectionObserver = original;
  }
});
