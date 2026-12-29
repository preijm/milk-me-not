import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import App from './App.tsx'
import { ErrorBoundary } from './components/common/ErrorBoundary'
import { preloadBrandPage } from './lib/brandPage'
import { captureBuiltBrand, hasBuiltBrand } from './lib/builtBrand'
import { captureBuiltProduct, hasBuiltProduct } from './lib/builtProduct'
import { preloadProductPage } from './lib/productPage'
import { startErrorReporting } from './lib/errorReporting'
import { registerServiceWorker } from './lib/registerServiceWorker'
import { recoverFromStaleDeploys } from './lib/staleDeploy'
import './index.css'

// Reveal page once styles are loaded (prevents FOUC)
document.documentElement.classList.add('ready');

// The build writes a canonical into the file for each fixed route (routeHeads
// in vite.config.ts) so a crawler has one before any script runs. From here
// <Seo> owns it. Left in, it would sit first in the head and still name the
// landing page after a Back press — and Counterscale reads the first canonical
// in preference to the address.
document.querySelector('link[rel="canonical"]')?.remove();

// Errors thrown outside React's render — a rejected promise in a handler, a
// throw inside a timer, a dynamic import that fails. The boundary below never
// sees those, and they are most of what goes wrong once a page is running.
startErrorReporting();

// A tab left open across a deploy asks for page chunks that no longer exist.
// One automatic reload picks up the new version. See staleDeploy.ts.
recoverFromStaleDeploys();

// Makes the site installable from a phone's browser. Caches nothing.
registerServiceWorker();

const mount = () => createRoot(document.getElementById("root")!).render(
  // Outside every provider on purpose. The crash this exists for came from
  // inside one of them, and a boundary within the tree would have gone down
  // with it.
  <ErrorBoundary>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </ErrorBoundary>
);

// A product's or brand's file carries its data. Take it, and have the page's
// code ready too, so the first thing drawn is the finished page. Not a top-level await:
// the page's chunk may import this one, and each would wait for the other.
captureBuiltProduct(document);
captureBuiltBrand(document);
if (hasBuiltProduct()) void preloadProductPage().then(mount);
else if (hasBuiltBrand()) void preloadBrandPage().then(mount);
else mount();
