import { test, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';

const html = readFileSync('index.html', 'utf8');
const page = new DOMParser().parseFromString(html, 'text/html');
const tag = (key) => page.querySelector(`meta[property="${key}"], meta[name="${key}"]`)?.content;

test('a shared link has a title, a description and a picture', () => {
  expect(page.title).toMatch(/EduPath/);
  expect(tag('description').length).toBeLessThanOrEqual(160);
  expect(tag('og:title')).toBeTruthy();
  expect(tag('og:description')).toBe(tag('description'));
  expect(tag('twitter:card')).toBe('summary_large_image');
});

test('the picture is a full address to a file that ships', () => {
  const image = new URL(tag('og:image'));
  expect(image.protocol).toBe('https:');
  expect(existsSync(`public${image.pathname}`)).toBe(true);
  expect(tag('og:image:alt')).toBeTruthy();
});
