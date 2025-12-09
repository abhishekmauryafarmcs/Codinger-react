import fs from 'fs'
import path from 'path'

const sourceDir = path.resolve('e:/New folder/codinger/images')
const targetDir = path.resolve('e:/New folder/codinger/react-codinger/public/images')

function ensureDir(p) {
  if (!fs.existsSync(p)) fs.mkdirSync(p, { recursive: true })
}

function copyRecursive(src, dest) {
  const stat = fs.statSync(src)
  if (stat.isDirectory()) {
    ensureDir(dest)
    for (const entry of fs.readdirSync(src)) {
      copyRecursive(path.join(src, entry), path.join(dest, entry))
    }
  } else {
    fs.copyFileSync(src, dest)
  }
}

try {
  ensureDir(targetDir)
  copyRecursive(sourceDir, targetDir)
  console.log('✅ Copied images to', targetDir)
} catch (e) {
  console.error('❌ Failed to copy images:', e.message)
  process.exit(1)
}

