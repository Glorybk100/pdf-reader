// Lets Metro bundle the offline dictionary database (assets/dict/wordnet.db).
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);
config.resolver.assetExts.push('db');

module.exports = config;
