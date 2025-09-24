function isValidEmail(email) {
    if (typeof email !== 'string') return false;
    if (email.length === 0 || email.length > 254) return false;
    if (email.includes(' ')) return false; // bo'sh joy taqiqlangan

    const parts = email.split('@');
    if (parts.length !== 2) return false;

    const [local, domain] = parts;
    if (local.length === 0 || local.length > 64) return false;
    if (domain.length === 0 || domain.length > 255) return false;

    if (local[0] === '.' || local[local.length - 1] === '.') return false;
    if (local.indexOf('..') !== -1) return false; // ketma-ket nuqta yo'q

    const localAllowed = "!#$%&'*+/=?^_`{|}~-";
    for (let i = 0; i < local.length; i++) {
        const ch = local[i];
        const code = ch.charCodeAt(0);
        const isAlphaNum = (code >= 48 && code <= 57) ||
            (code >= 65 && code <= 90) ||  // Bu yerda || qo'shildi
            (code >= 97 && code <= 122);
        if (ch === '.') continue;
        if (isAlphaNum) continue;
        if (localAllowed.indexOf(ch) !== -1) continue;
        return false;
    }

    const labels = domain.split('.');
    if (labels.some(l => l.length === 0)) return false; // bo'sh label (masalan "..") yo'q

    for (let i = 0; i < labels.length; i++) {
        const label = labels[i];
        if (label.length > 63) return false;
        if (label[0] === '-' || label[label.length - 1] === '-') return false;

        for (let j = 0; j < label.length; j++) {
            const ch = label[j];
            const code = ch.charCodeAt(0);
            const isAlphaNum = (code >= 48 && code <= 57) || // 0-9
                (code >= 65 && code <= 90) || // A-Z
                (code >= 97 && code <= 122);  // a-z
            if (isAlphaNum) continue;
            if (ch === '-') continue;
            return false;
        }
    }

    const lastLabel = labels[labels.length - 1];
    if (lastLabel.length < 2) return false;

    return true;
}

function isValidPhone(phone) {
    phone = phone.trim()
    let hasPlus = false
    if (phone[0] === '+') {
        hasPlus = true
        phone = phone.slice(1)
    }

    let digits = ''
    for (let i = 0; i < phone.length; i++) {
        const ch = phone[i];
        if (ch >= "0" && ch <= "9") {
            digits += ch;
        } else if (ch === " " || ch === "-" || ch === "(" || ch === ")") {
            continue;
        } else {
            return false;
        }
    }

    if (hasPlus) {
        if (digits.length === 12 && digits.startsWith("998")) {
            return true;
        }
    } else {
        if (digits.length === 12 && digits.startsWith("998")) {
            return true;
        }
    }

    return false
}

function isValidDate(dateString) {
    const parts = dateString.split('-')
    const year = parseInt(parts[0], 10)
    const month = parseInt(parts[1], 10)
    const day = parseInt(parts[2], 10)

    if (parts.length !== 3 || isNaN(year) || isNaN(month) || isNaN(day)) {
        return false
    }

    if (month < 1 || month > 12 || day < 1 || day > 31) {
        return false
    }

    const monthLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

    if (year % 400 === 0 || (year % 100 !== 0 && year % 4 === 0)) {
        monthLengths[1] = 29 // Fevralni 29 kunga o'zgartirish
    }

    return day <= monthLengths[month - 1]
}

function isValidBloodType(bloodType) {
    const validTypes = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    return validTypes.includes(bloodType)
}

module.exports = { isValidEmail, isValidPhone, isValidDate, isValidBloodType }