const mongoose = require('mongoose');
const { GridFSBucket } = require('mongodb');

let gridFSBucket;

const initializeGridFS = () => {
  gridFSBucket = new GridFSBucket(
    mongoose.connection.db,
    {
      bucketName: 'candidateFiles',
    }
  );

  console.log('GridFS initialized');
};

const getGridFSBucket = () => {
  if (!gridFSBucket) {
    throw new Error('GridFS has not been initialized');
  }

  return gridFSBucket;
};

module.exports = {
  initializeGridFS,
  getGridFSBucket,
};
