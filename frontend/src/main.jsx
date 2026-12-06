import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { DialogHost } from './naf/ui/dialogs.jsx';
import './index.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
      {/* نوافذ التأكيد والسؤال والتنبيه — naf-dialogs، مرّةً في الجذر */}
      <DialogHost />
    </BrowserRouter>
  </React.StrictMode>
);
