// Exposes React on the global scope so the legacy screen/component modules
// (which use `const { useState } = React;` and `React.Component`) keep working
// unchanged under the Vite/ESM build. Imported first by main.jsx, so the
// assignment runs before any component module is evaluated.
import React from 'react';
import * as ReactDOMClient from 'react-dom/client';

globalThis.React = React;
globalThis.ReactDOM = { createRoot: ReactDOMClient.createRoot };
