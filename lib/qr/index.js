'use strict';
const QRCode = require('./core/qrcode');
const svgTag = require('./svg-tag');

module.exports.toSVG = function toSVG(text, opts) {
  opts = opts || {};
  const qr = QRCode.create(text, { errorCorrectionLevel: opts.ecl || 'M' });
  return svgTag.render(qr, {
    type: 'svg',
    margin: opts.margin == null ? 2 : opts.margin,
    width: opts.width || 260,
    color: {
      dark: opts.dark || '#00315d',
      light: opts.light || '#ffffff'
    }
  });
};
