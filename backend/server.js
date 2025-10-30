require('dotenv').config(); // Load environment variables from .env file
const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const bcrypt = require('bcryptjs');
const path = require('path');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const authMiddleware = require('./middleware/auth');
const softAuthMiddleware = require('./middleware/softAuth');

const app = express();
const port = process.env.PORT || 3000;

// --- Connection URI for MongoDB ---
// Make sure your MongoDB server is running.
// 'afr' will be the name of the database.
const uri = "mongodb://localhost:27017/afr";

const client = new MongoClient(uri);
let db;

async function run() {
    try {
        // Connect the client to the server
        await client.connect();
        db = client.db('afr'); // Get a handle to the 'afr' database
        console.log("Successfully connected to MongoDB!");

        // --- Seed Database (for development) ---
        async function seedDatabase() {
            // --- Seed Users ---
            const usersCollection = db.collection('users');
            const userCount = await usersCollection.countDocuments();
            if (userCount === 0) {
                console.log('No users found. Seeding database with sample users...');
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash('password123', salt);
                await usersCollection.insertMany([
                    { fullName: 'Aisha Bello', email: 'aisha@example.com', password: hashedPassword, earnings: 25000, avatarUrl: 'https://i.pravatar.cc/150?u=aisha', surveysTaken: 50, ranking: '#1', createdAt: new Date() },
                    { fullName: 'Tunde Adebayo', email: 'tunde@example.com', password: hashedPassword, earnings: 22500, avatarUrl: 'https://i.pravatar.cc/150?u=tunde', surveysTaken: 45, ranking: '#2', createdAt: new Date() },
                    { fullName: 'Ngozi Okoro', email: 'ngozi@example.com', password: hashedPassword, earnings: 21000, avatarUrl: 'https://i.pravatar.cc/150?u=ngozi', surveysTaken: 42, ranking: '#3', createdAt: new Date() },
                    { fullName: 'Fatima Yusuf', email: 'fatima@example.com', password: hashedPassword, earnings: 14000, avatarUrl: 'https://i.pravatar.cc/150?u=fatima', surveysTaken: 30, ranking: '#5', createdAt: new Date() },
                ]);
            }

            // --- Seed Notifications ---
            const notificationsCollection = db.collection('notifications');
            const notificationCount = await notificationsCollection.countDocuments();
            if (notificationCount === 0) {
                console.log('No notifications found. Seeding database with sample notifications...');
                await notificationsCollection.insertMany([
                    { message: 'New survey "Market Research: Coffee Habits" is available.', time: '2 hours ago', read: false, userId: 'all' },
                    { message: 'Your reward for "Customer Satisfaction" has been processed.', time: '1 day ago', read: false, userId: 'all' },
                    { message: 'Welcome to Survey Africa! Complete your profile to get started.', time: '3 days ago', read: true, userId: 'all' },
                ]);
            }

            // --- Seed Surveys ---
            const surveysCollection = db.collection('surveys');
            const surveyCount = await surveysCollection.countDocuments();
            let seededSurveys = [];
            if (surveyCount === 0) {
                console.log('No surveys found. Seeding database with sample surveys...');
                // Get a user to be the creator of the surveys
                const surveyCreator = await usersCollection.findOne({ email: 'aisha@example.com' });
                const surveysToSeed = [
                    {
                        title: 'Community Health Assessment',
                        status: 'Active',
                        responses: 350,
                        reward: 450,
                        visibility: 'public',
                        createdAt: new Date('2024-05-25T08:00:00Z'),
                        createdBy: surveyCreator._id,
                    },
                    {
                        title: 'New Product Feedback',
                        status: 'Active',
                        responses: 89,
                        reward: 250,
                        visibility: 'invite-only',
                        createdAt: new Date('2024-05-22T14:00:00Z'),
                        createdBy: surveyCreator._id,
                    },
                    {
                        title: 'Customer Satisfaction Survey 2024',
                        status: 'Active',
                        responses: 150,
                        reward: 300,
                        visibility: 'public',
                        createdAt: new Date('2024-05-20T10:00:00Z'),
                        createdBy: surveyCreator._id,
                    },
                    {
                        title: 'Website Usability Test',
                        status: 'Draft',
                        responses: 0,
                        reward: 500,
                        visibility: 'unlisted',
                        createdAt: new Date('2024-05-18T09:00:00Z'),
                        createdBy: surveyCreator._id,
                    },
                    { title: 'Employee Engagement Poll', status: 'Closed', responses: 500, reward: 150, visibility: 'private', createdAt: new Date('2024-05-15T11:00:00Z'), createdBy: surveyCreator._id },
                    { title: 'Market Research: Coffee Habits', status: 'Closed', responses: 1200, reward: 200, visibility: 'public', createdAt: new Date('2024-04-30T16:00:00Z'), createdBy: surveyCreator._id },
                ];
                const result = await surveysCollection.insertMany(surveysToSeed);
                seededSurveys = Object.values(result.insertedIds).map(id => new ObjectId(id));
                console.log('Database seeded.');
            }

            // --- Seed Responses (for analytics) ---
            const responsesCollection = db.collection('responses');
            const responseCount = await responsesCollection.countDocuments();
            if (responseCount === 0 && seededSurveys.length > 0) {
                console.log('Seeding responses for analytics...');
                const respondingUser = await usersCollection.findOne({ email: 'tunde@example.com' });
                const responsesToSeed = [
                    // Spread responses over a few days for the line chart
                    { surveyId: seededSurveys[0], userId: respondingUser._id, answers: [], submittedAt: new Date('2024-05-25T10:00:00Z') },
                    { surveyId: seededSurveys[0], userId: respondingUser._id, answers: [], submittedAt: new Date('2024-05-25T11:00:00Z') },
                    { surveyId: seededSurveys[1], userId: respondingUser._id, answers: [], submittedAt: new Date('2024-05-26T12:00:00Z') },
                    { surveyId: seededSurveys[2], userId: respondingUser._id, answers: [], submittedAt: new Date('2024-05-26T13:00:00Z') },
                    { surveyId: seededSurveys[0], userId: respondingUser._id, answers: [], submittedAt: new Date('2024-05-27T09:00:00Z') },
                    { surveyId: seededSurveys[1], userId: respondingUser._id, answers: [], submittedAt: new Date('2024-05-28T15:00:00Z') },
                    { surveyId: seededSurveys[2], userId: respondingUser._id, answers: [], submittedAt: new Date('2024-05-28T16:00:00Z') },
                ];
                await responsesCollection.insertMany(responsesToSeed);
                console.log('Responses seeded.');
            }
        }
        await seedDatabase();

        // --- Middleware ---
        app.use(express.json()); // for parsing application/json

        // --- Static Folder for Uploads ---
        // This makes the 'uploads' directory publicly accessible
        app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

        // --- Multer Storage Configuration ---
        const avatarStorage = multer.diskStorage({
            destination: function (req, file, cb) {
                cb(null, 'backend/uploads/avatars/'); // Make sure this folder exists
            },
            filename: function (req, file, cb) {
                cb(null, `${req.user.id}-${Date.now()}${path.extname(file.originalname)}`);
            }
        });
        const surveyAssetStorage = multer.diskStorage({
            destination: function (req, file, cb) {
                cb(null, 'backend/uploads/surveys/'); // Make sure this folder exists
            },
            filename: function (req, file, cb) {
                cb(null, `${req.user.id}-survey-${Date.now()}${path.extname(file.originalname)}`);
            }
        });

        const uploadAvatar = multer({ storage: avatarStorage });
        const uploadSurveyAsset = multer({ storage: surveyAssetStorage });

        // --- API Routes ---
        // A simple test route to make sure the API is working
        app.get('/api/test', (req, res) => {
            res.json({ message: "Backend is connected and running!" });
        });

        // --- User Signup Endpoint ---
        app.post('/api/auth/signup', async (req, res) => {
            try {
                const { fullName, email, password } = req.body;

                // Basic validation
                if (!fullName || !email || !password) {
                    return res.status(400).json({ message: 'All fields are required.' });
                }

                const usersCollection = db.collection('users');

                // Check if user already exists
                const existingUser = await usersCollection.findOne({ email: email.toLowerCase() });
                if (existingUser) {
                    return res.status(409).json({ message: 'An account with this email already exists.' });
                }

                // Hash the password
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(password, salt);

                // Create the new user document
                const newUser = {
                    fullName,
                    email: email.toLowerCase(),
                    password: hashedPassword,
                    createdAt: new Date(),
                    // Add default fields for the dashboard profile
                    avatarUrl: `https://i.pravatar.cc/150?u=${email.toLowerCase()}`,
                    surveysTaken: 0,
                    earnings: 0.00,
                    pendingRewards: 0.00,
                    ranking: 'New Member',
                };

                await usersCollection.insertOne(newUser);

                res.status(201).json({ message: 'User registered successfully.' });
            } catch (error) {
                console.error('Signup Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- User Login Endpoint ---
        app.post('/api/auth/login', async (req, res) => {
            try {
                const { email, password } = req.body;

                if (!email || !password) {
                    return res.status(400).json({ message: 'Email and password are required.' });
                }

                const usersCollection = db.collection('users');
                const user = await usersCollection.findOne({ email: email.toLowerCase() });

                if (!user) {
                    // Return a generic error message for security
                    return res.status(401).json({ message: 'Invalid credentials.' });
                }

                const isMatch = await bcrypt.compare(password, user.password);

                if (!isMatch) {
                    return res.status(401).json({ message: 'Invalid credentials.' });
                }

                // User matched, create and sign a JWT
                const payload = {
                    user: { id: user._id, name: user.fullName }
                };

                const token = jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: '1h' });

                res.json({ token });

            } catch (error) {
                console.error('Login Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Forgot Password Endpoint ---
        app.post('/api/auth/forgot-password', async (req, res) => {
            try {
                const { email } = req.body;
                const usersCollection = db.collection('users');
                const user = await usersCollection.findOne({ email: email.toLowerCase() });

                if (!user) {
                    // We send a success response even if the user doesn't exist to prevent email enumeration
                    return res.json({ message: 'If an account with that email exists, a password reset link has been sent.' });
                }

                // Generate a reset token
                const resetToken = crypto.randomBytes(32).toString('hex');
                const passwordResetToken = crypto.createHash('sha256').update(resetToken).digest('hex');
                const passwordResetExpires = Date.now() + 10 * 60 * 1000; // Token expires in 10 minutes

                await usersCollection.updateOne(
                    { _id: user._id },
                    { $set: { passwordResetToken, passwordResetExpires } }
                );

                // In a real app, you would email this link. For development, we log it.
                const resetUrl = `http://localhost:${port}/reset-password.html?token=${resetToken}`;
                console.log('Password Reset URL (for development):', resetUrl);

                res.json({ message: 'If an account with that email exists, a password reset link has been sent.' });

            } catch (error) {
                console.error('Forgot Password Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Reset Password Endpoint ---
        app.post('/api/auth/reset-password/:token', async (req, res) => {
            try {
                const hashedToken = crypto.createHash('sha256').update(req.params.token).digest('hex');
                const { password } = req.body;

                const usersCollection = db.collection('users');
                const user = await usersCollection.findOne({
                    passwordResetToken: hashedToken,
                    passwordResetExpires: { $gt: Date.now() } // Check if token is not expired
                });

                if (!user) {
                    return res.status(400).json({ message: 'Token is invalid or has expired.' });
                }

                // Hash new password
                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(password, salt);

                // Update user's password and remove reset token fields
                await usersCollection.updateOne(
                    { _id: user._id },
                    { $set: { password: hashedPassword, passwordResetToken: undefined, passwordResetExpires: undefined } }
                );

                res.json({ message: 'Password has been reset successfully.' });
            } catch (error) {
                console.error('Reset Password Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Update User Profile Endpoint (Protected) ---
        app.put('/api/users/profile', authMiddleware, async (req, res) => {
            try {
                const { fullName } = req.body;
                const usersCollection = db.collection('users');

                if (!fullName) {
                    return res.status(400).json({ message: 'Full name is required.' });
                }

                const result = await usersCollection.updateOne(
                    { _id: new ObjectId(req.user.id) },
                    { $set: { fullName } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).json({ message: 'User not found.' });
                }

                res.json({ message: 'Profile updated successfully.' });
            } catch (error) {
                console.error('Update Profile Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Change Password Endpoint (Protected) ---
        app.post('/api/users/change-password', authMiddleware, async (req, res) => {
            try {
                const { currentPassword, newPassword } = req.body;
                const usersCollection = db.collection('users');

                if (!currentPassword || !newPassword) {
                    return res.status(400).json({ message: 'All password fields are required.' });
                }

                const user = await usersCollection.findOne({ _id: new ObjectId(req.user.id) });

                if (!user) {
                    return res.status(404).json({ message: 'User not found.' });
                }

                const isMatch = await bcrypt.compare(currentPassword, user.password);
                if (!isMatch) {
                    return res.status(401).json({ message: 'Incorrect current password.' });
                }

                const salt = await bcrypt.genSalt(10);
                const hashedPassword = await bcrypt.hash(newPassword, salt);

                await usersCollection.updateOne({ _id: user._id }, { $set: { password: hashedPassword } });

                res.json({ message: 'Password changed successfully.' });
            } catch (error) {
                console.error('Change Password Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Upload Avatar Endpoint (Protected) ---
        app.post('/api/users/avatar', authMiddleware, uploadAvatar.single('avatar'), async (req, res) => {
            try {
                if (!req.file) {
                    return res.status(400).json({ message: 'No file uploaded.' });
                }

                const usersCollection = db.collection('users');
                const avatarUrl = `/uploads/avatars/${req.file.filename}`;

                const result = await usersCollection.updateOne(
                    { _id: new ObjectId(req.user.id) },
                    { $set: { avatarUrl: avatarUrl } }
                );

                if (result.matchedCount === 0) {
                    return res.status(404).json({ message: 'User not found.' });
                }

                res.json({ message: 'Avatar updated successfully.', newAvatarUrl: avatarUrl });
            } catch (error) {
                console.error('Avatar Upload Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Upload Survey Asset Endpoint (Protected) ---
        app.post('/api/surveys/upload-asset', authMiddleware, uploadSurveyAsset.single('asset'), async (req, res) => {
            try {
                if (!req.file) {
                    return res.status(400).json({ message: 'No file uploaded.' });
                }

                // The file is uploaded, now return its public URL
                const assetUrl = `/uploads/surveys/${req.file.filename}`;

                res.json({ message: 'Asset uploaded successfully.', assetUrl: assetUrl });

            } catch (error) {
                console.error('Survey Asset Upload Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Delete Account Endpoint (Protected) ---
        app.delete('/api/users/profile', authMiddleware, async (req, res) => {
            try {
                const userId = new ObjectId(req.user.id);
                const usersCollection = db.collection('users');
                const surveysCollection = db.collection('surveys');
                const responsesCollection = db.collection('responses');

                // In a real-world scenario with high data integrity needs, this should be a transaction.
                // For this implementation, we'll perform the deletes sequentially.

                // 1. Find all surveys created by the user
                const userSurveys = await surveysCollection.find({ createdBy: userId }).project({ _id: 1 }).toArray();
                const surveyIds = userSurveys.map(s => s._id);

                // 2. Delete all responses associated with those surveys
                if (surveyIds.length > 0) {
                    await responsesCollection.deleteMany({ surveyId: { $in: surveyIds } });
                }

                // 3. Delete all surveys created by the user
                await surveysCollection.deleteMany({ createdBy: userId });

                // 4. Delete the user account itself
                const result = await usersCollection.deleteOne({ _id: userId });

                if (result.deletedCount === 0) {
                    return res.status(404).json({ message: 'User not found.' });
                }

                res.json({ message: 'Account deleted successfully.' });
            } catch (error) {
                console.error('Delete Account Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get User Profile Endpoint (Protected) ---
        app.get('/api/users/profile', authMiddleware, async (req, res) => {
            try {
                const usersCollection = db.collection('users');
                // req.user.id is attached by the authMiddleware
                const user = await usersCollection.findOne(
                    { _id: new ObjectId(req.user.id) },
                    { projection: { password: 0 } } // Exclude password from the result
                );

                if (!user) {
                    return res.status(404).json({ message: 'User not found.' });
                }

                res.json(user);
            } catch (error) {
                console.error('Get Profile Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Recent Surveys Endpoint (Protected) ---
        app.get('/api/surveys/recent', authMiddleware, async (req, res) => {
            try {
                const surveysCollection = db.collection('surveys');
                const recentSurveys = await surveysCollection
                    .find({ status: { $in: ['Active', 'Closed'] } }) // Find only active or closed surveys
                    .sort({ createdAt: -1 }) // Sort by most recent
                    .limit(5) // Limit to 5 results
                    .project({ title: 1, status: 1, responses: 1 }) // Only return needed fields
                    .toArray();

                // Map _id to id for frontend consistency
                const surveysWithId = recentSurveys.map(s => ({ ...s, id: s._id }));

                res.json(surveysWithId);
            } catch (error) {
                console.error('Get Recent Surveys Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Notifications Endpoint (Protected) ---
        app.get('/api/notifications', authMiddleware, async (req, res) => {
            try {
                const notificationsCollection = db.collection('notifications');
                // In a real app, you'd fetch notifications for the specific user (req.user.id)
                const notifications = await notificationsCollection
                    .find({ userId: 'all' }) // For now, fetch general notifications
                    .sort({ createdAt: -1 })
                    .limit(10)
                    .toArray();
                res.json(notifications);
            } catch (error) {
                console.error('Get Notifications Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Leaderboard Endpoint (Protected) ---
        app.get('/api/users/leaderboard', authMiddleware, async (req, res) => {
            try {
                const usersCollection = db.collection('users');
                const topEarners = await usersCollection
                    .find()
                    .sort({ earnings: -1 }) // Sort by earnings, highest first
                    .limit(5) // Get top 5
                    .project({ fullName: 1, earnings: 1, avatarUrl: 1 }) // Only get needed fields
                    .toArray();

                // Map fullName to name for frontend consistency
                const leaderboard = topEarners.map(u => ({
                    name: u.fullName,
                    earnings: u.earnings,
                    avatarUrl: u.avatarUrl
                }));

                res.json(leaderboard);
            } catch (error) {
                console.error('Get Leaderboard Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get My Surveys Endpoint (Protected) ---
        app.get('/api/surveys/my-surveys', authMiddleware, async (req, res) => {
            try {
                const surveysCollection = db.collection('surveys');
                // Find surveys created by the currently logged-in user
                const mySurveys = await surveysCollection
                    .find({ createdBy: new ObjectId(req.user.id) })
                    .sort({ createdAt: -1 })
                    .project({ title: 1, status: 1, responses: 1, visibility: 1 })
                    .toArray();

                // Map _id to id for frontend consistency
                const surveysWithId = mySurveys.map(s => ({ ...s, id: s._id }));

                res.json(surveysWithId);
            } catch (error) {
                console.error('Get My Surveys Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Create Survey Endpoint (Protected) ---
        app.post('/api/surveys', authMiddleware, async (req, res) => {
            try {
                const surveyPayload = req.body;
                const surveysCollection = db.collection('surveys');

                const newSurvey = {
                    ...surveyPayload,
                    createdBy: new ObjectId(req.user.id),
                    createdAt: new Date(),
                    responses: 0, // Initialize responses
                };

                const result = await surveysCollection.insertOne(newSurvey);
                res.status(201).json({ ...newSurvey, _id: result.insertedId });

            } catch (error) {
                console.error('Create Survey Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Update Survey Endpoint (Protected) ---
        app.put('/api/surveys/:id', authMiddleware, async (req, res) => {
            try {
                const { id } = req.params;
                const surveyPayload = req.body;
                const surveysCollection = db.collection('surveys');

                // Find the survey to ensure the user owns it
                const existingSurvey = await surveysCollection.findOne({ _id: new ObjectId(id) });

                if (!existingSurvey) {
                    return res.status(404).json({ message: 'Survey not found.' });
                }

                if (existingSurvey.createdBy.toString() !== req.user.id) {
                    return res.status(403).json({ message: 'User not authorized to edit this survey.' });
                }

                // Remove fields that shouldn't be updated directly
                delete surveyPayload._id;
                delete surveyPayload.createdBy;
                delete surveyPayload.createdAt;

                const result = await surveysCollection.updateOne(
                    { _id: new ObjectId(id) },
                    { $set: { ...surveyPayload, updatedAt: new Date() } }
                );

                res.json({ message: 'Survey updated successfully.' });

            } catch (error) {
                console.error('Update Survey Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Survey for Editing Endpoint (Protected) ---
        app.get('/api/surveys/:id/edit', authMiddleware, async (req, res) => {
            try {
                const { id } = req.params;
                const surveysCollection = db.collection('surveys');

                const survey = await surveysCollection.findOne({ _id: new ObjectId(id) });

                if (!survey) {
                    return res.status(404).json({ message: 'Survey not found.' });
                }

                if (survey.createdBy.toString() !== req.user.id) {
                    return res.status(403).json({ message: 'User not authorized to view this survey.' });
                }

                res.json({ ...survey, id: survey._id }); // Map _id to id
            } catch (error) {
                console.error('Get Survey for Edit Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Single Survey Details (Public) ---
        app.get('/api/surveys/:id', async (req, res) => {
            try {
                const { id } = req.params;
                const surveysCollection = db.collection('surveys');

                const survey = await surveysCollection.findOne(
                    { _id: new ObjectId(id) },
                    { projection: { title: 1, status: 1, responses: 1 } } // Only public fields
                );

                if (!survey) {
                    return res.status(404).json({ message: 'Survey not found.' });
                }

                res.json({ ...survey, id: survey._id });
            } catch (error) {
                console.error('Get Single Survey Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Generate Invite Token Endpoint (Protected) ---
        app.post('/api/surveys/:id/generate-token', authMiddleware, async (req, res) => {
            try {
                const { id: surveyId } = req.params;
                const surveysCollection = db.collection('surveys');
                const tokensCollection = db.collection('survey_tokens');

                // Ensure the user owns the survey
                const survey = await surveysCollection.findOne({ _id: new ObjectId(surveyId) });
                if (!survey || survey.createdBy.toString() !== req.user.id) {
                    return res.status(403).json({ message: 'User not authorized to generate a token for this survey.' });
                }

                // Generate a new, unique token
                const token = crypto.randomBytes(16).toString('hex');
                const newToken = {
                    surveyId: new ObjectId(surveyId),
                    token,
                    status: 'active', // Can be 'active', 'used'
                    createdAt: new Date(),
                    // Optionally add an expiry date
                    // expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000) // 7 days
                };

                await tokensCollection.insertOne(newToken);

                const inviteUrl = `http://localhost:${port}/take-survey.html?id=${surveyId}&invite_token=${token}`;

                res.status(201).json({ message: 'Invite token generated successfully.', inviteUrl });
            } catch (error) {
                console.error('Generate Token Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Survey for Taking Endpoint (Public) ---
        app.get('/api/surveys/:id/take', softAuthMiddleware, async (req, res) => {
            try {
                const { id } = req.params;
                const surveysCollection = db.collection('surveys');

                const survey = await surveysCollection.findOne({ _id: new ObjectId(id) });

                if (!survey) {
                    return res.status(404).json({ message: 'Survey not found.' });
                }

                // If survey is invite-only, validate the token
                if (survey.visibility === 'invite-only') {
                    const { invite_token } = req.query;
                    if (!invite_token) {
                        return res.status(401).json({ message: 'This survey is by invitation only. An invite token is required.' });
                    }

                    const tokensCollection = db.collection('survey_tokens');
                    const validToken = await tokensCollection.findOne({ token: invite_token, surveyId: new ObjectId(id), status: 'active' });

                    if (!validToken) {
                        return res.status(403).json({ message: 'The provided invite token is invalid, expired, or has already been used.' });
                    }
                }

                // Basic check: survey must be active
                if (survey.status !== 'Active') {
                    return res.status(403).json({ message: 'This survey is not currently active.' });
                }

                let hasUserSubmitted = false;
                // If a user is logged in (identified by softAuthMiddleware), check if they've already responded
                if (req.user && req.user.id) {
                    const responsesCollection = db.collection('responses');
                    const existingResponse = await responsesCollection.findOne({
                        surveyId: new ObjectId(id),
                        userId: new ObjectId(req.user.id)
                    });
                    if (existingResponse) {
                        hasUserSubmitted = true;
                    }
                }

                // Remove sensitive data before sending to frontend
                // (e.g., createdBy, createdAt, updatedAt, password if not needed for client-side check)
                delete survey.createdBy;
                delete survey.createdAt;
                delete survey.updatedAt;

                // Return survey data along with the submission status flag
                res.json({ ...survey, id: survey._id, hasUserSubmitted });
            } catch (error) {
                console.error('Get Survey for Taking Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Submit Survey Responses Endpoint (Protected) ---
        app.post('/api/surveys/:id/submit', authMiddleware, async (req, res) => {
            try {
                const { id: surveyId } = req.params;
                const { answers } = req.body;
                const userId = req.user.id;

                if (!answers || !Array.isArray(answers)) {
                    return res.status(400).json({ message: 'Invalid answers format.' });
                }

                const surveysCollection = db.collection('surveys');
                const usersCollection = db.collection('users');
                const responsesCollection = db.collection('responses');

                const survey = await surveysCollection.findOne({ _id: new ObjectId(surveyId) });

                if (!survey) {
                    return res.status(404).json({ message: 'Survey not found.' });
                }

                // Check if survey is active
                if (survey.status !== 'Active') {
                    return res.status(403).json({ message: 'This survey is not currently active and cannot accept responses.' });
                }

                // Check for one response per user
                if (survey.oneResponsePerUser) {
                    const existingResponse = await responsesCollection.findOne({
                        surveyId: new ObjectId(surveyId),
                        userId: new ObjectId(userId)
                    });
                    if (existingResponse) {
                        return res.status(409).json({ message: 'You have already submitted a response for this survey.' });
                    }
                }

                // Check max responses
                if (survey.maxResponses && survey.responses >= survey.maxResponses) {
                    return res.status(403).json({ message: 'This survey has reached its maximum number of responses.' });
                }

                // Save the response
                const newResponse = {
                    surveyId: new ObjectId(surveyId),
                    userId: new ObjectId(userId),
                    answers,
                    submittedAt: new Date(),
                };
                await responsesCollection.insertOne(newResponse);

                // Increment survey response count
                await surveysCollection.updateOne({ _id: new ObjectId(surveyId) }, { $inc: { responses: 1 } });

                // Increment user's surveys taken count and update their earnings
                const surveyReward = survey.reward || 0;
                await usersCollection.updateOne({ _id: new ObjectId(userId) }, { $inc: { surveysTaken: 1, earnings: surveyReward } });

                res.status(201).json({ message: 'Responses submitted successfully.' });

            } catch (error) {
                console.error('Submit Responses Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Featured Surveys Endpoint (Public) ---
        app.get('/api/surveys/featured', async (req, res) => {
            try {
                const surveysCollection = db.collection('surveys');
                const featuredSurveys = await surveysCollection
                    .find({ status: 'Active', visibility: 'public' })
                    .sort({ createdAt: -1 })
                    .limit(4)
                    .project({ title: 1, reward: 1 })
                    .toArray();

                // Map _id to id for frontend consistency
                const surveysWithId = featuredSurveys.map(s => ({ ...s, id: s._id }));

                res.json(surveysWithId);
            } catch (error) {
                console.error('Get Featured Surveys Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Analytics: Responses Over Time (Protected) ---
        app.get('/api/analytics/responses-over-time', authMiddleware, async (req, res) => {
            try {
                const surveysCollection = db.collection('surveys');
                const responsesCollection = db.collection('responses');

                // 1. Find all surveys created by the current user
                const userSurveys = await surveysCollection.find({ createdBy: new ObjectId(req.user.id) }).project({ _id: 1 }).toArray();
                const userSurveyIds = userSurveys.map(s => s._id);

                // 2. Aggregate responses for those surveys
                const responsesOverTime = await responsesCollection.aggregate([
                    { $match: { surveyId: { $in: userSurveyIds } } },
                    {
                        $group: {
                            _id: { $dateToString: { format: "%Y-%m-%d", date: "$submittedAt" } },
                            count: { $sum: 1 }
                        }
                    },
                    { $sort: { _id: 1 } }, // Sort by date
                    { $limit: 30 } // Limit to last 30 days of activity
                ]).toArray();

                res.json(responsesOverTime);
            } catch (error) {
                console.error('Get Responses Over Time Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Analytics: Survey Status Breakdown (Protected) ---
        app.get('/api/analytics/survey-status-breakdown', authMiddleware, async (req, res) => {
            try {
                const surveysCollection = db.collection('surveys');

                const statusBreakdown = await surveysCollection.aggregate([
                    { $match: { createdBy: new ObjectId(req.user.id) } },
                    {
                        $group: {
                            _id: "$status",
                            count: { $sum: 1 }
                        }
                    },
                    {
                        $project: {
                            status: "$_id",
                            count: 1,
                            _id: 0
                        }
                    }
                ]).toArray();

                res.json(statusBreakdown);

            } catch (error) {
                console.error('Get Status Breakdown Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Available Public Surveys Endpoint (Public) ---
        app.get('/api/surveys/available', async (req, res) => {
            try {
                const surveysCollection = db.collection('surveys');
                const availableSurveys = await surveysCollection
                    .find({ status: 'Active', visibility: 'public' })
                    .sort({ createdAt: -1 })
                    .project({ title: 1, reward: 1, responses: 1 })
                    .toArray();

                // Map _id to id for frontend consistency
                const surveysWithId = availableSurveys.map(s => ({ ...s, id: s._id }));

                res.json(surveysWithId);
            } catch (error) {
                console.error('Get Available Surveys Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Survey Analytics Endpoint (Protected) ---
        app.get('/api/surveys/:id/analytics', authMiddleware, async (req, res) => {
            try {
                const { id: surveyId } = req.params;
                const surveysCollection = db.collection('surveys');
                const responsesCollection = db.collection('responses');

                // 1. Find the survey and verify ownership
                const survey = await surveysCollection.findOne({ _id: new ObjectId(surveyId) });
                if (!survey) {
                    return res.status(404).json({ message: 'Survey not found.' });
                }
                if (survey.createdBy.toString() !== req.user.id) {
                    return res.status(403).json({ message: 'User not authorized to view these analytics.' });
                }

                // 2. Fetch all responses for this survey
                const responses = await responsesCollection.find({ surveyId: new ObjectId(surveyId) }).toArray();

                // 3. Initialize analytics structure based on survey questions
                const analyticsResults = survey.questions.map((question, index) => {
                    const result = {
                        questionIndex: index,
                        text: question.text,
                        type: question.type,
                        totalResponses: 0,
                    };
                    if (question.type === 'multiple-choice' || question.type === 'checkbox') {
                        result.options = {};
                        question.options.forEach(opt => { result.options[opt] = 0; });
                        if (question.hasOther) {
                            result.options['Other'] = 0;
                            result.otherAnswers = [];
                        }
                    } else if (question.type === 'rating' || question.type === 'scale') {
                        result.distribution = {};
                        result.sum = 0;
                        result.average = 0;
                    } else if (question.type === 'nps') {
                        result.promoters = 0;
                        result.passives = 0;
                        result.detractors = 0;
                        result.score = 0;
                    } else if (question.type === 'text') {
                        result.answers = [];
                    }
                    return result;
                });

                // 4. Process each response and aggregate the data
                responses.forEach(response => {
                    response.answers.forEach(answerObj => {
                        // Find the question in the original survey by text (more robust than index)
                        const questionIndex = survey.questions.findIndex(q => q.text === answerObj.questionText);
                        if (questionIndex === -1) return;

                        const result = analyticsResults[questionIndex];
                        const answer = answerObj.answer;

                        if (answer === null || answer === undefined) return;

                        result.totalResponses++;

                        if (result.type === 'multiple-choice') {
                            if (result.options.hasOwnProperty(answer)) {
                                result.options[answer]++;
                            } else { // Handles "Other"
                                result.options['Other']++;
                                result.otherAnswers.push(answer);
                            }
                        } else if (result.type === 'checkbox' && Array.isArray(answer)) {
                            answer.forEach(opt => {
                                if (result.options.hasOwnProperty(opt)) result.options[opt]++;
                            });
                        } else if ((result.type === 'rating' || result.type === 'scale') && typeof answer === 'number') {
                            result.distribution[answer] = (result.distribution[answer] || 0) + 1;
                            result.sum += answer;
                        } else if (result.type === 'nps' && typeof answer === 'number') {
                            if (answer >= 9) result.promoters++;
                            else if (answer >= 7) result.passives++;
                            else result.detractors++;
                        } else if (result.type === 'text' && typeof answer === 'string' && answer.trim() !== '') {
                            result.answers.push(answer);
                        }
                    });
                });

                // 5. Final calculations (averages, NPS score)
                analyticsResults.forEach(result => {
                    if ((result.type === 'rating' || result.type === 'scale') && result.totalResponses > 0) {
                        result.average = (result.sum / result.totalResponses).toFixed(2);
                    } else if (result.type === 'nps' && result.totalResponses > 0) {
                        const promoterPercent = (result.promoters / result.totalResponses) * 100;
                        const detractorPercent = (result.detractors / result.totalResponses) * 100;
                        result.score = Math.round(promoterPercent - detractorPercent);
                    }
                });

                res.json({ title: survey.title, totalResponses: responses.length, results: analyticsResults });
            } catch (error) {
                console.error('Get Survey Analytics Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Request Withdrawal Endpoint (Protected) ---
        app.post('/api/billing/request-withdrawal', authMiddleware, async (req, res) => {
            try {
                const { amount, method, details } = req.body;
                const userId = new ObjectId(req.user.id);
                const usersCollection = db.collection('users');
                const withdrawalsCollection = db.collection('withdrawals');

                const parsedAmount = parseFloat(amount);
                if (isNaN(parsedAmount) || parsedAmount <= 0) {
                    return res.status(400).json({ message: 'Invalid withdrawal amount.' });
                }

                // In a real app, you'd have a minimum withdrawal amount from config
                const MINIMUM_WITHDRAWAL = 1000;
                if (parsedAmount < MINIMUM_WITHDRAWAL) {
                    return res.status(400).json({ message: `Minimum withdrawal amount is ₦${MINIMUM_WITHDRAWAL}.` });
                }

                const user = await usersCollection.findOne({ _id: userId });

                if (!user || user.earnings < parsedAmount) {
                    return res.status(400).json({ message: 'Insufficient balance.' });
                }

                // Create a withdrawal record
                const newWithdrawal = {
                    userId,
                    amount: parsedAmount,
                    method,
                    details, // e.g., { bankName: '...', accountNumber: '...' }
                    status: 'pending', // Other statuses: 'completed', 'failed'
                    createdAt: new Date()
                };
                await withdrawalsCollection.insertOne(newWithdrawal);

                // Deduct the amount from the user's earnings
                await usersCollection.updateOne(
                    { _id: userId },
                    { $inc: { earnings: -parsedAmount } }
                );

                // In a real app, you would now trigger the payment processing via Paystack or another gateway.
                // For now, we just record it as pending.

                res.status(201).json({ message: 'Withdrawal request submitted successfully. It will be processed shortly.' });

            } catch (error) {
                console.error('Request Withdrawal Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Get Withdrawal History Endpoint (Protected) ---
        app.get('/api/billing/history', authMiddleware, async (req, res) => {
            try {
                const withdrawalsCollection = db.collection('withdrawals');
                const history = await withdrawalsCollection.find({ userId: new ObjectId(req.user.id) }).sort({ createdAt: -1 }).toArray();
                res.json(history);
            } catch (error) {
                console.error('Get Withdrawal History Error:', error);
                res.status(500).json({ message: 'An internal server error occurred.' });
            }
        });

        // --- Serve Frontend Files ---
        // This will serve the HTML, CSS, and JS files from your 'frontend' directory
        const frontendPath = path.join(__dirname, '../frontend');
        app.use(express.static(frontendPath));

        // For any other route, serve the index.html file for client-side routing
        app.get('*', (req, res) => {
            res.sendFile(path.join(frontendPath, 'index.html'));
        });

        app.listen(port, () => {
            console.log(`Server running at http://localhost:${port}`);
        });

    } catch (err) {
        console.error("Failed to connect to MongoDB or start server", err);
        process.exit(1);
    }
}

run().catch(console.dir);