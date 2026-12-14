const mongoose = require('mongoose');

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, 'Name is required'],
            trim: true,
            maxlength: [80, 'Name cannot exceed 80 characters']
        },
        email: {
            type: String,
            required: [true, 'Email is required'],
            unique: true,
            lowercase: true,
            trim: true,
            match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address']
        },
        password: {
            type: String,
            required: [true, 'Password is required'],
            minlength: [6, 'Password must be at least 6 characters'],
            select: false
        },
        role: {
            type: String,
            enum: ['user', 'admin'],
            default: 'user'
        },
        isVerified: {
            type: Boolean,
            default: false
        },
        otpHash: {
            type: String,
            select: false
        },
        otpPurpose: {
            type: String,
            enum: ['account_verification', 'event_booking']
        },
        otpEventId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Event'
        },
        otpExpiresAt: Date,
        otpRequestedAt: Date,
        otpAttempts: {
            type: Number,
            default: 0
        }
    },
    { timestamps: true }
);

userSchema.set('toJSON', {
    transform: (doc, ret) => {
        delete ret.password;
        delete ret.otpHash;
        delete ret.otpPurpose;
        delete ret.otpEventId;
        delete ret.otpExpiresAt;
        delete ret.otpRequestedAt;
        delete ret.otpAttempts;
        delete ret.__v;
        return ret;
    }
});

module.exports = mongoose.model('User', userSchema);
