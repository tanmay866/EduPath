import API from './assessmentService';

export const generateRoadmap = async () => {
  try {
    const response = await API.post('/roadmap/generate');
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/** Read a job posting against the curriculum. */
export const analyseJobPosting = async (jobDescription, roleHint = null) => {
  try {
    const response = await API.post('/roadmap/analyse-job', { jobDescription, roleHint });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/** The active roadmap for the role the learner is currently working towards. */
export const getRoadmap = async () => {
  try {
    const response = await API.get('/roadmap');
    return response.data;
  } catch (error) {
    // The status travels with it: 404 means no plan yet, anything else means
    // the plan could not be read, and the two need different screens.
    throw error.response ? { ...error.response.data, status: error.response.status } : error;
  }
};

export const getRoadmapHistory = async () => {
  try {
    const response = await API.get('/roadmap/history');
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const getRoadmapById = async (roadmapId) => {
  try {
    const response = await API.get(`/roadmap/${roadmapId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateSkillStatus = async (skill, status) => {
  try {
    const response = await API.patch('/roadmap/skill-status', { skill, status });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/** Rebuild the active plan around newer results, keeping progress. */
export const adaptRoadmap = async () => {
  try {
    const response = await API.post('/roadmap/adapt');
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

/** Tick or untick one task in a week of the active roadmap. */
export const updateTaskStatus = async (weekNumber, taskIndex, done) => {
  try {
    const response = await API.patch('/roadmap/task-status', {
      week_number: weekNumber,
      task_index: taskIndex,
      done,
    });
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateRoadmapSkillsProfile = async (payload) => {
  try {
    const response = await API.put('/profile/skills', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

export const updateRoadmapAvailability = async (payload) => {
  try {
    const response = await API.put('/profile/availability', payload);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Throws a saved plan away for good. The plan being worked from is refused by
// the server rather than hidden here, so the reason can be shown.
export const deleteRoadmap = async (roadmapId) => {
  try {
    const response = await API.delete(`/roadmap/${roadmapId}`);
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};

// Clears out every plan a newer one replaced. Finished plans and plans for
// tracks stepped away from are left alone by the server.
export const deleteSupersededRoadmaps = async () => {
  try {
    const response = await API.delete('/roadmap/superseded');
    return response.data;
  } catch (error) {
    throw error.response?.data || error;
  }
};
