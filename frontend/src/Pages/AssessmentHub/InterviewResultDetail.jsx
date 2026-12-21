import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getInterviewResult } from '../Services/interviewResultService';
import { Card, Button, Loading, Empty } from '../../design';
import { Page } from './components/QuizStages';
import { InterviewSummary } from './components/InterviewStages';

/** One past mock interview, in the same screen that closes a live one. */
const InterviewResultDetail = () => {
  const { resultId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const token = sessionStorage.getItem('token');
    if (!token) navigate('/signin');
  }, [navigate]);

  useEffect(() => {
    const fetchResult = async () => {
      try {
        setLoading(true);
        const response = await getInterviewResult(resultId);
        setData(response.data?.data);
        setError(null);
      } catch (err) {
        console.error('Failed to load interview result:', err);
        setError('This interview could not be loaded.');
      } finally {
        setLoading(false);
      }
    };

    fetchResult();
  }, [resultId]);

  if (loading) {
    return <Page title="Mock interview"><Card><Loading label="Loading interview" /></Card></Page>;
  }

  if (error || !data) {
    return (
      <Page title="Mock interview">
        <Card>
          <Empty action={<Button onClick={() => navigate('/assessment-hub/mock-interview/results')}>Back to results</Button>}>
            {error || 'This interview could not be loaded.'}
          </Empty>
        </Card>
      </Page>
    );
  }

  return (
    <InterviewSummary
      data={data}
      onAgain={() => navigate('/assessment-hub/mock-interview')}
      onResults={() => navigate('/assessment-hub/mock-interview/results')}
    />
  );
};

export default InterviewResultDetail;
