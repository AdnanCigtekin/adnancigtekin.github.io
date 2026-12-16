import { logoColor, readLogo } from "./logoColor";

test("ignores white backgrounds, JPEG near-whites and transparent pixels", () => {
  const background = [255, 255, 255, 255, 231, 255, 253, 255, 255, 0, 0, 0];
  expect(logoColor(background)).toBeNull();
  expect(logoColor([...background, ...background, 0, 100, 50, 255])).toEqual([0, 1, .5]);
});

test("samples each new logo at runtime without a company palette", () => {
  const getImageData = jest.fn()
    .mockReturnValueOnce({ data: [150, 15, 0, 255] })
    .mockReturnValueOnce({ data: [0, 30, 120, 255] });
  const context = jest.spyOn(HTMLCanvasElement.prototype, "getContext")
    .mockReturnValue({ drawImage: jest.fn(), getImageData });
  try {
    expect(readLogo({ src: "new-company.jpg" })).toEqual([1, .1, 0]);
    expect(readLogo({ src: "different.jpg" })).toEqual([0, .25, 1]);
    expect(readLogo({ src: "new-company.jpg" })).toEqual([1, .1, 0]);
    expect(getImageData).toHaveBeenCalledTimes(2);
  } finally {
    context.mockRestore();
  }
});
