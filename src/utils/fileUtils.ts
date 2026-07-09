// @ts-nocheck — bare RN migratsiyasi: tiplar bosqichma-bosqich qo'shiladi
import { Alert } from 'react-native';
import DocumentPicker, { types as DocumentTypes } from 'react-native-document-picker';
import { launchImageLibrary } from 'react-native-image-picker';

/**
 * Opens a document picker for selecting files
 * @param {Object} options - Picker options
 * @param {Array} options.allowedMimeTypes - Allowed MIME types (e.g. ['application/pdf', 'image/*'])
 * @param {boolean} options.multiple - Allow multiple file selection
 * @returns {Promise<Object|Array|null>} - Selected file(s) or null if cancelled
 */
export const pickDocument = async (options = {}) => {
    try {
        console.log('Picking document with options:', options);
        // By default use DocumentPicker which supports all the formats listed (pdf, docs, images, videos, archives, code, etc.)
        // We only switch to ImagePicker if explicitly restricted to images AND NOT generic '*/*'
        const isStrictImageRequest = options.allowedMimeTypes &&
            options.allowedMimeTypes.length > 0 &&
            !options.allowedMimeTypes.includes('*/*') &&
            options.allowedMimeTypes.every(type => type.startsWith('image/'));

        if (isStrictImageRequest) {
            // Use react-native-image-picker for strict image requests
            const result = await launchImageLibrary({
                mediaType: 'photo',
                quality: 1,
                selectionLimit: 1,
            });

            if (!result.didCancel && result.assets && result.assets.length > 0) {
                const asset = result.assets[0];
                return {
                    uri: asset.uri,
                    name: asset.fileName || (asset.uri ? asset.uri.split('/').pop() : 'image.jpg'),
                    size: asset.fileSize,
                    type: asset.type || 'image/jpeg', // Fallback
                    width: asset.width,
                    height: asset.height
                };
            }
        } else {
            // Universal Picker (react-native-document-picker)
            // This handles: .doc, .docx, .pdf, .txt, .xls, .ppt, .zip, .rar, .py, .js, .apk, etc.
            const pickType = Array.isArray(options.allowedMimeTypes) && options.allowedMimeTypes.length > 0
                ? options.allowedMimeTypes
                : [DocumentTypes.allFiles];

            let picked;
            try {
                picked = options.multiple
                    ? await DocumentPicker.pick({ type: pickType, allowMultiSelection: true, copyTo: 'cachesDirectory' })
                    : [await DocumentPicker.pickSingle({ type: pickType, copyTo: 'cachesDirectory' })];
            } catch (err) {
                if (DocumentPicker.isCancel(err)) return null;
                throw err;
            }

            if (picked && picked.length > 0) {
                const raw = picked[0];
                const asset = {
                    uri: raw.fileCopyUri || raw.uri,
                    name: raw.name,
                    size: raw.size,
                    mimeType: raw.type,
                };

                // Ensure we have a valid name and type
                let name = asset.name;
                if (!name) {
                    name = asset.uri.split('/').pop() || 'file';
                }

                // If MIME type is missing or generic, try to guess from extension or defaut to octet-stream
                let type = asset.mimeType;
                if (!type || type === 'application/octet-stream') {
                    const ext = name.split('.').pop().toLowerCase();
                    // Map common extensions if needed, or stick to octet-stream which backend usually handles fine
                    const mimeMap = {
                        'jpg': 'image/jpeg', 'png': 'image/png', 'pdf': 'application/pdf',
                        'doc': 'application/msword', 'docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                        'xls': 'application/vnd.ms-excel', 'xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                        'ppt': 'application/vnd.ms-powerpoint', 'pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                        'zip': 'application/zip', 'rar': 'application/x-rar-compressed',
                        'mp3': 'audio/mpeg', 'mp4': 'video/mp4'
                    };
                    if (mimeMap[ext]) type = mimeMap[ext];
                }

                const fileInfo = {
                    uri: asset.uri,
                    name: name,
                    size: asset.size,
                    type: type || 'application/octet-stream' // Safe default
                };
                console.log('Picked file info:', fileInfo);
                return fileInfo;
            }
        }
        return null;
    } catch (error) {
        console.error('Error picking document:', error);
        Alert.alert('Xatolik', 'Fayl tanlashda xatolik: ' + error.message);
        return null;
    }
};

/**
 * Gets file size in human-readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted file size (e.g. "1.5 MB")
 */
export const getReadableFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';

    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));

    return parseFloat((bytes / Math.pow(1024, i)).toFixed(2)) + ' ' + sizes[i];
};

/**
 * Gets file extension from filename or URI
 * @param {string} fileNameOrUri - File name or URI
 * @returns {string} - File extension without dot (e.g. "pdf")
 */
export const getFileExtension = (fileNameOrUri) => {
    if (!fileNameOrUri) return '';
    return fileNameOrUri.split('.').pop().toLowerCase();
};

/**
 * Determines file type based on extension or MIME type
 * @param {Object} file - File object with name and/or type properties
 * @returns {string} - File type category (document, image, video, audio, etc.)
 */
export const getFileType = (file) => {
    if (!file) return 'unknown';

    // Check by MIME type first
    if (file.type) {
        if (file.type.startsWith('image/')) return 'image';
        if (file.type.startsWith('video/')) return 'video';
        if (file.type.startsWith('audio/')) return 'audio';
        if (file.type === 'application/pdf') return 'pdf';
        if (file.type.includes('word') || file.type === 'application/msword' ||
            file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
            return 'document';
        }
    }

    // Fallback to extension check
    const ext = getFileExtension(file.name || file.uri || '');

    if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'image';
    if (['mp4', 'mov', 'avi', 'webm'].includes(ext)) return 'video';
    if (['mp3', 'wav', 'ogg', 'm4a'].includes(ext)) return 'audio';
    if (ext === 'pdf') return 'pdf';
    if (['doc', 'docx'].includes(ext)) return 'document';
    if (['xls', 'xlsx'].includes(ext)) return 'spreadsheet';
    if (['ppt', 'pptx'].includes(ext)) return 'presentation';
    if (['zip', 'rar', 'tar', 'gz'].includes(ext)) return 'archive';

    return 'unknown';
};

/**
 * Creates form data with file for API upload
 * @param {Object} file - File object with uri, name, and type
 * @param {string} fieldName - Form field name
 * @returns {FormData} - FormData object ready for API upload
 */
export const createFileFormData = (file, fieldName = 'file') => {
    const formData = new FormData();

    if (file) {
        formData.append(fieldName, {
            uri: file.uri,
            type: file.type || 'application/octet-stream',
            name: file.name || 'file'
        });
    }

    return formData;
};

export default {
    pickDocument,
    getReadableFileSize,
    getFileExtension,
    getFileType,
    createFileFormData
};
