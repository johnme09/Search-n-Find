import multer from 'multer'
import path from 'node:path'
import crypto from 'node:crypto'

const storage = multer.diskStorage({
    destination: 'uploads/',
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase()
        cb(null, `${crypto.randomUUID()}${ext}`)
    },
})

const ALLOWED = new Set(['image/jpeg', 'image/png', 'image/webp'])

export const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
    fileFilter: (_req, file, cb) => {
        if (!ALLOWED.has(file.mimetype)) {
            return cb(new Error('Only JPEG, PNG, or WebP images are allowed'))
        }
        cb(null, true)
    },
})