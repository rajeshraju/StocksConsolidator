/** Prints the environment variables for your login. The password is never stored. */
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline';
import { Writable } from 'node:stream';
import bcrypt from 'bcryptjs';

let muted = false;
const output = new Writable({
  write(chunk, _encoding, done) {
    if (!muted) process.stdout.write(chunk);
    done();
  },
});
const rl = createInterface({ input: process.stdin, output, terminal: true });

rl.question('Password (12+ characters, hidden): ', async (password) => {
  rl.close();
  console.log('');
  if (password.length < 12 || Buffer.byteLength(password) > 72) {
    console.error('Use 12 to 72 characters.');
    process.exit(1);
  }
  const hash = await bcrypt.hash(password, 12);
  console.log(`APP_PASSWORD_HASH_B64=${Buffer.from(hash).toString('base64')}`);
  console.log(`SESSION_SECRET=${randomBytes(48).toString('base64url')}`);
});
muted = true;
