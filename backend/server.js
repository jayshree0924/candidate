const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

require('dotenv').config();

const candidateRoutes = require('./routes/candidateRoutes');

const {
    initializeGridFS,
} = require('./config/gridfs');


const app = express();

app.use(cors());
app.use(express.json());

mongoose.connection.once('open', () => {
    initializeGridFS();
});

app.use(
    '/api/candidates',
    candidateRoutes
);

mongoose
    .connect(process.env.MONGO_URI)
    .then(() => {
        console.log(
            'MongoDB connected successfully'
        );
    })

    .catch((error) => {
        console.error(
            'MongoDB connection failed:',
            error
        );
    });

app.get('/', (req, res) => {
    res.send(
        'Candidate Profile API is running'
    );
});

const PORT =
    process.env.PORT || 5000;


app.listen(PORT, () => {
    console.log(
        `Server running on port ${PORT}`
    );
});