const { withAppDelegate } = require('expo/config-plugins');

const START = 'FirebaseApp.configure()';
const LAUNCH = /^([ \t]*)return super\.application\(application, didFinishLaunchingWithOptions: launchOptions\)/m;

/**
 * Starts Firebase when the iOS app launches. React Native Firebase 26 can't find
 * its place in Expo SDK 58's AppDelegate and only warns, so this does it instead.
 * Remove it once the app is on React Native Firebase 27.
 */
module.exports = function withFirebaseStart(config) {
  return withAppDelegate(config, (mod) => {
    let { contents } = mod.modResults;
    if (contents.includes(START)) return mod;
    if (!LAUNCH.test(contents)) throw new Error('with-firebase-start: AppDelegate.swift has changed, so Firebase would not start.');
    if (!/^import FirebaseCore$/m.test(contents)) contents = `import FirebaseCore\n${contents}`;
    mod.modResults.contents = contents.replace(LAUNCH, `$1${START}\n\n$&`);
    return mod;
  });
};
