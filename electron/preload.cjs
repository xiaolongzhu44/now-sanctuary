const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('nowSanctuaryDesktop', {
  isDesktop: true,
  platform: process.platform,
});
