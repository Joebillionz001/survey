import express from 'express';
import { protect, admin } from '../middleware/authMiddleware.mjs';
import Survey from '../models/Survey.mjs';
import Response from '../models/Response.mjs';

const router = express.Router();

// @route   POST /api/surveys
// @desc    Create a new survey
// @access  Private
router.post('/', protect, async (req, res) => {
    const { title, description, questions } = req.body;

    try {
        const survey = new Survey({
            title,
            description,
            questions,
            user: req.user._id, // from protect middleware
        });

        const createdSurvey = await survey.save();
        res.status(201).json(createdSurvey);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/surveys
// @desc    Get all surveys
// @access  Public
router.get('/', async (req, res) => {
    try {
        const surveys = await Survey.find({}).populate('user', 'name');
        res.json(surveys);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/surveys/:id
// @desc    Get a single survey by ID
// @access  Public
router.get('/:id', async (req, res) => {
    try {
        const survey = await Survey.findById(req.params.id);
        if (survey) {
            res.json(survey);
        } else {
            res.status(404).json({ message: 'Survey not found' });
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   POST /api/surveys/:id/responses
// @desc    Submit a response to a survey
// @access  Private
router.post('/:id/responses', protect, async (req, res) => {
    const { answers } = req.body;
    const surveyId = req.params.id;
    const userId = req.user._id;

    try {
        // Check if the survey exists
        const survey = await Survey.findById(surveyId);
        if (!survey) {
            return res.status(404).json({ message: 'Survey not found' });
        }

        const response = new Response({
            survey: surveyId,
            user: userId,
            answers,
        });

        await response.save();
        res.status(201).json({ message: 'Response submitted successfully' });
    } catch (error) {
        // Handle the unique index violation (duplicate submission)
        if (error.code === 11000) {
            return res.status(400).json({ message: 'You have already submitted a response for this survey' });
        }
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   DELETE /api/surveys/:id
// @desc    Delete a survey
// @access  Private/Admin
router.delete('/:id', protect, async (req, res) => {
    try {
        const survey = await Survey.findById(req.params.id);

        if (!survey) {
            return res.status(404).json({ message: 'Survey not found' });
        }

        // Check if user is the owner of the survey or an admin
        if (survey.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(401).json({ message: 'User not authorized' });
        }

        await survey.deleteOne();
        res.json({ message: 'Survey removed' });
    } catch (error) {
        res.status(500).json({ message: 'Server Error' });
    }
});

// @route   GET /api/surveys/:id/results
// @desc    Get the aggregated results for a survey
// @access  Private
router.get('/:id/results', protect, async (req, res) => {
    try {
        const surveyId = req.params.id;
        const survey = await Survey.findById(surveyId).lean(); // .lean() for a plain JS object

        if (!survey) {
            return res.status(404).json({ message: 'Survey not found' });
        }

        // Optional: Check if user owns the survey or is an admin to view results
        // if (survey.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
        //     return res.status(401).json({ message: 'Not authorized to view these results' });
        // }

        const responses = await Response.find({ survey: surveyId });

        const results = {
            _id: survey._id,
            title: survey.title,
            totalResponses: responses.length,
            questions: survey.questions.map(question => {
                const questionResults = {};
                // Initialize all options with 0 votes
                question.options.forEach(option => {
                    questionResults[option] = 0;
                });

                // Count votes from responses
                responses.forEach(response => {
                    const answer = response.answers.find(ans => ans.questionId.equals(question._id));
                    if (answer && answer.selectedOption in questionResults) {
                        questionResults[answer.selectedOption]++;
                    }
                });
                return { ...question, results: questionResults };
            })
        };

        res.json(results);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Server Error' });
    }
});

export default router;