const path = require('path');

module.exports = {
  entry: './flex-stack-in-card.js',
  output: {
    filename: 'flex-stack-in-card.js',
    path: path.resolve(__dirname, 'dist'),
  },
  devServer: {
    static: {
      directory: __dirname,
    },
    headers: {
      'Access-Control-Allow-Origin': '*',
    },
    compress: true,
    port: 9000,
  },
};
