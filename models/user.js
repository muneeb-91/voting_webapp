const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

// Create Person Schema
const userSchema = mongoose.Schema({
    name: {
        type: String,
        required: true
    },
    age: {
        type: Number,
        required: true
    },
    emial: {
        type: String,
    },
    mobile: {
        type: String
    },
    address: {
        type: String,
        required: true
    },
    idCardNumber: {
        type: Number,
        required: true,
        unique: true
    },
    password: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ['voter', 'admin'],
        default: 'voter'
    },
    isVoted: {
        type: Boolean,
        default: false
    }
});

userSchema.pre('save', async function(next){
    const user = this;

    // Hash the password is it has been modified or new
    if(!user.isModified('password')) return next();

    try{
        // salt genration
        const salt = await bcrypt.genSalt(10);

        // hash password 
        const hashedPassword = await bcrypt.hash(user.password, salt);

        // override the plain password with the hashed password
        user.password = hashedPassword;

        next();
    }catch(err){
        return next(err);
    }
})

// Comparing Passwords after hashing
userSchema.methods.comparePassword = async function(candidatePassword){
    try{
        const isMatch = await bcrypt.compare(candidatePassword, this.password);
        return isMatch;
    }catch(err){
        throw err;
    }
}

// Create Person Model and Export it
const User = mongoose.model('User', userSchema);
module.exports = User;