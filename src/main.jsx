import React from 'react';
import ReactDOM from 'react-dom/client';
import {
  createBrowserRouter,
  Navigate,
  RouterProvider,
} from 'react-router-dom';
import { GoogleOAuthProvider } from '@react-oauth/google';

import App from './App';
import { ROUTES } from './routes/routePaths';
import { ROUTE_PROPERTIES } from './routes';

import './index.css';

const appRouter = createBrowserRouter([
  {
    path: '/',
    element: <App />,
    children: ROUTE_PROPERTIES,
  },
  {
    path: '*',
    element: <Navigate to={ROUTES.LOGIN} replace />,
  },
]);

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <GoogleOAuthProvider
      clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID}
    >
      <RouterProvider router={appRouter} />
    </GoogleOAuthProvider>
  </React.StrictMode>
);
