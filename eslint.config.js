import firebaseRulesPlugin from '@firebase/eslint-plugin-security-rules';

const recommended = firebaseRulesPlugin.configs['flat/recommended'];
const recommendedConfigs = Array.isArray(recommended) ? recommended : [recommended];

export default [
  {
    ignores: [
      'node_modules/**/*',
      'dist/**/*',
      'dist-server/**/*',
      'api/**/*',
      '.data/**/*',
    ],
  },
  ...recommendedConfigs,
];
