import mongoose from 'mongoose';

const answerSchema = new mongoose.Schema({
    questionId: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
    },
    selectedOption: {
        type: String,
        required: true,
    }
});

const responseSchema = new mongoose.Schema({
    survey: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'Survey',
    },
    user: {
        type: mongoose.Schema.Types.ObjectId,
        required: true,
        ref: 'User',
    },
    answers: [answerSchema],
}, {
    timestamps: true,
});

// Prevent a user from submitting more than one response per survey
responseSchema.index({ survey: 1, user: 1 }, { unique: true });

const Response = mongoose.model('Response', responseSchema);

export default Response;