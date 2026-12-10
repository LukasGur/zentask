import {getInitials} from './initials';

describe('getInitials', () => {
  it.each([
    ['Anette', 'AN'],
    ['anette.black', 'AB'],
    ['anette_van-der.black', 'AB'],
    ['Anette Black', 'AB'],
    ['x', 'X'],
    ['', ''],
    ['...', ''],
    ['42', '42'],
    ['émile.zola', 'ÉZ'],
  ])('%p gives %p', (name, initials) => {
    expect(getInitials(name)).toBe(initials);
  });
});
