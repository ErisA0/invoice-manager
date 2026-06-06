// Validation utilities

export const validateEmail = (email) => {
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return re.test(email);
};

export const validatePhone = (phone) => {
    const re = /^[\d\s\-\+\(\)]+$/;
    return re.test(phone);
};

export const validateRequired = (value) => {
    return value !== null && value !== undefined && value.toString().trim() !== '';
};

export const validateNumber = (value, min = null, max = null) => {
    const num = parseFloat(value);
    if (isNaN(num)) return false;
    if (min !== null && num < min) return false;
    if (max !== null && num > max) return false;
    return true;
};

export const validateCustomer = (customer) => {
    const errors = {};

    if (!validateRequired(customer.name)) {
        errors.name = 'Name is required';
    }

    if (!validateRequired(customer.email)) {
        errors.email = 'Email is required';
    } else if (!validateEmail(customer.email)) {
        errors.email = 'Invalid email format';
    }

    if (customer.phone && !validatePhone(customer.phone)) {
        errors.phone = 'Invalid phone format';
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    };
};

export const validateInvoice = (invoice) => {
    const errors = {};

    if (!invoice.customerId) {
        errors.customerId = 'Customer is required';
    }

    if (!invoice.invoiceDate) {
        errors.invoiceDate = 'Invoice date is required';
    }

    if (!invoice.dueDate) {
        errors.dueDate = 'Due date is required';
    }

    if (invoice.dueDate && invoice.invoiceDate && new Date(invoice.dueDate) < new Date(invoice.invoiceDate)) {
        errors.dueDate = 'Due date must be after invoice date';
    }

    if (!invoice.items || invoice.items.length === 0) {
        errors.items = 'At least one item is required';
    } else {
        invoice.items.forEach((item, index) => {
            if (!validateRequired(item.description)) {
                errors[`items.${index}.description`] = 'Description is required';
            }
            if (!validateNumber(item.quantity, 1)) {
                errors[`items.${index}.quantity`] = 'Quantity must be at least 1';
            }
            if (!validateNumber(item.unitPrice, 0)) {
                errors[`items.${index}.unitPrice`] = 'Unit price must be 0 or greater';
            }
        });
    }

    return {
        isValid: Object.keys(errors).length === 0,
        errors,
    };
};


