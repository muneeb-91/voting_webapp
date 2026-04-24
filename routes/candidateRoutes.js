const express = require('express');
const router = express.Router();
const User = require('./../models/user');
const {jwtAuthMiddleware, generateToken} = require('./../jwt');
const Candidate = require('../models/candidate');

const checkAdminRole = async (userId)=>{
  try{
    const user = await User.findById(userId);
    return user.role === 'admin';
  }catch(err){
    return false;
  }
}

// Post method to add a Candidate
router.post('/', jwtAuthMiddleware, async (req, res) =>{
try{
  if(! await checkAdminRole(req.user.id))
    return res.status(403).json({message: 'User does not have admin role!'})
    const data = req.body // req.body contains the parsed data by the body parser

  //Create a new User document using the mongoose model
  const newCandidate = new Candidate(data);

  // Save the new person to the database
  const response = await newCandidate.save();
  console.log('Data Successfully Saved!');  
  
  res.status(200).json({response: response});
}catch(err){
  console.log(err);
  res.status(500).json({error: 'Internal Server Error!'});
}
})

router.put('/:candidateId', jwtAuthMiddleware, async (req, res) => {
  try{
    if(!checkAdminRole(req.user.id))
    return res.status(403).json({message: 'User does not have admin role!'})

    const candidateId = req.params.candidateId; // Extract the id from the URL parameter
    const updatedCandidateData = req.body;
    
    const response = await Candidate.findByIdAndUpdate(candidateId, updatedCandidateData, {
      new: true,
      validators: true,
    })
    if(!response) {
      return res.status(403).json({message: 'Candidate not found!'})
    }

    console.log('Candidate data updated!');
    res.status(200).json({message: 'Candidate data Updated!', response: response});
  }catch(err){
    console.log(err);
    res.status(500).json({error: "Internal Server Error!"});
  }
})

router.delete('/:candidateId', jwtAuthMiddleware, async (req, res) => {
  try{
    if(!checkAdminRole(req.user.id))
    return res.status(403).json({message: 'User does not have admin role!'})

    const candidateId = req.params.candidateId; // Extract the id from URL parameter
    
    const response = await Candidate.findByIdAndDelete(candidateId)
    if(!response) {
      return res.status(403).json({message: 'Candidate not found!'})
    }

    console.log('Candidate Deleted!');
    res.status(200).json({message: 'Candidate Deleted!', response: response});
  }catch(err){
    console.log(err);
    res.status(500).json({error: "Internal Server Error!"});
  }
})

// Voting
router.post('/vote/:candidateId', jwtAuthMiddleware, async (req, res)=>{
  // admin cannot vote
  // user can only vote once

  const candidateId = req.params.candidateId;
  const userId = req.user.id;

  try{
    const candidate = await Candidate.findById(candidateId);
    if(!candidate)
      return res.status(403).json({messsage: 'Candidate not found'});

    const user = await User.findById(userId);
    if(!user)
      return res.status(403).json({message: 'User not found'})

    if(user.isVoted)
      return res.status(400).json({message: 'You have already voted'})

    if(user.role == 'admin')
      return res.status(400).json({message: 'You are an admin and not eligible to vote'})

    // Update the candidate document to record the vote
    candidate.votes.push({user: userId})
    candidate.voteCount++;
    await candidate.save();

    // Update the user document
    user.isVoted = true;
    await user.save();

    res.status(200).json({message: 'Vote recorded successfully'})

  }catch(err){
    console.log(err);
    res.status(500).json({error: "Internal Server Error!"});
  }

})

router.get('/vote/count', async (req, res)=>{
  try{
    // Find all the candidates and sorting them according to descending order
  const candidate = await Candidate.find().sort({voteCount: 'desc'});

  // Map the candidates to only return thier name and voteCounts
  const voteRecord = candidate.map((data)=>{
    return{
      party: data.party,
      count: data.voteCount
    }
  });
  res.status(200).json(voteRecord);
  }catch(err){
    console.log(err);
    res.status(500).json({error: "Internal Server Error!"});
  }

})  
module.exports = router;