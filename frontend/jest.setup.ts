import '@testing-library/jest-dom'

// Polyfill necesario en jsdom para componentes que llaman a scrollIntoView (ej. NewProjectPage)
if (typeof HTMLElement !== 'undefined' && !HTMLElement.prototype.scrollIntoView) {
  HTMLElement.prototype.scrollIntoView = jest.fn()
}
