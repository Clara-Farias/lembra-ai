// Roda depois de "npx cap add android": coloca o ícone, a tela de abertura, o ícone da notificação
// e uma assinatura fixa (assim cada versão nova instala por cima da anterior sem perder seus dados).
import { cpSync, readFileSync, writeFileSync } from 'node:fs';

cpSync('recursos/android/res', 'android/app/src/main/res', { recursive: true });

const gradle = 'android/app/build.gradle';
let s = readFileSync(gradle, 'utf8');
if (!s.includes('// lembra-ai')) {
  s += `
// lembra-ai: assinatura fixa e número de versão automático
android {
    signingConfigs {
        debug {
            storeFile rootProject.file('../assinatura/lembra-ai.keystore')
            storePassword 'android'
            keyAlias 'androiddebugkey'
            keyPassword 'android'
        }
    }
    defaultConfig {
        versionCode Integer.parseInt(System.getenv('GITHUB_RUN_NUMBER') ?: '1')
        versionName '1.' + (System.getenv('GITHUB_RUN_NUMBER') ?: '0')
    }
}
`;
  writeFileSync(gradle, s);
}
console.log('Projeto Android personalizado.');
