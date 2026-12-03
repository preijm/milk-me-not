import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.tsx'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { captureBuiltHead } from './lib/builtHead'
import { startErrorReporting } from './lib/errorReporting'
import { registerServiceWorker } from './lib/registerServiceWorker'
import { recoverFromStaleDeploys } from './lib/staleDeploy'
import './index.css'

// Reveal page once styles are loaded (prevents FOUC)
document.documentElement.classList.add('ready');

// The build writes a head into the file for each fixed route and rated product
// (routeHeads in vite.config.ts) so a crawler has one before any script runs.
// Keep what it says about a product, and drop its canonical: <Seo> owns that.
captureBuiltHead(document);

// Errors thrown outside React's render — a rejected promise in a handler, a
// throw inside a timer, a dynamic import that fails. The boundary below never
// sees those, and they are most of what goes wrong once a page is running.
startErrorReporting();

// A tab left open across a deploy asks for page chunks that no longer exist.
// One automatic reload picks up the new version. See staleDeploy.ts.
recoverFromStaleDeploys();

// Makes the site installable from a phone's browser. Caches nothing.
registerServiceWorker();

createRoot(document.getElementById("root")!).render(
  // Outside every provider on purpose. The crash this exists for came from
  // inside one of them, and a boundary within the tree would have gone down
  // with it.
  <ErrorBoundary>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </ErrorBoundary>
);
