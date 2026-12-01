import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Gamepad2, AlertTriangle, Plus, Minus } from 'lucide-react';
import { useGroup } from '../context/GroupContext';
import { useAuth } from '../context/AuthContext';
import { PrimaryButton } from '../components/ui/PrimaryButton';
import { SecondaryButton } from '../components/ui/SecondaryButton';

export const EditorialRecordSessionScreen: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { games, players, recordSession, createGame, checkDuplicate } = useGroup();

  const [selectedGameId, setSelectedGameId] = useState<string>(() => games[0]?.id || '');
  const [sessionDate, setSessionDate] = useState(() => new Date().toISOString().split('T')[0]);
  // Map of userId -> wins for currently selected players
  const [selectedWins, setSelectedWins] = useState<Record<string, number>>(() =>
    user ? { [user.id]: 0 } : {}
  );
  const [selectedOrder, setSelectedOrder] = useState<string[]>(() => (user ? [user.id] : []));

  const [showAddGame, setShowAddGame] = useState(false);
  const [newGameName, setNewGameName] = useState('');
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Sync default game if games load asynchronously
  useEffect(() => {
    if (!selectedGameId && games.length > 0) {
      setSelectedGameId(games[0].id);
    }
  }, [games, selectedGameId]);

  const togglePlayer = (playerId: string) => {
    setErrorMessage(null);
    if (selectedOrder.includes(playerId)) {
      setSelectedOrder(prev => prev.filter(id => id !== playerId));
      setSelectedWins(prev => {
        const copy = { ...prev };
        delete copy[playerId];
        return copy;
      });
    } else {
      setSelectedOrder(prev => [...prev, playerId]);
      setSelectedWins(prev => ({ ...prev, [playerId]: 0 }));
    }
  };

  const setPlayerWins = (playerId: string, wins: number) => {
    setErrorMessage(null);
    setSelectedWins(prev => ({ ...prev, [playerId]: Math.max(0, wins) }));
  };

  const handleAddGame = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newGameName.trim()) return;
    try {
      const created = await createGame(newGameName.trim().toUpperCase());
      setSelectedGameId(created.id);
      setNewGameName('');
      setShowAddGame(false);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to add game.');
    }
  };

  const totalMatches = selectedOrder.reduce((sum, id) => sum + (selectedWins[id] || 0), 0);
  const duplicateSession = selectedGameId
    ? checkDuplicate(sessionDate, selectedOrder, selectedGameId)
    : null;

  const selectedGameName = games.find(g => g.id === selectedGameId)?.name || '';

  const validate = (): boolean => {
    if (!selectedGameId) {
      setErrorMessage('Please select a game / league.');
      return false;
    }
    if (!sessionDate) {
      setErrorMessage('Please select a session date.');
      return false;
    }
    if (selectedOrder.length < 2) {
      setErrorMessage('Please select at least 2 players.');
      return false;
    }
    if (totalMatches <= 0) {
      setErrorMessage('Total matches must be at least 1 win.');
      return false;
    }
    setErrorMessage(null);
    return true;
  };

  const handleReviewClick = (e: React.FormEvent) => {
    e.preventDefault();
    if (validate()) {
      setIsReviewOpen(true);
    }
  };

  const handleFinalSubmit = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);
    try {
      const results = selectedOrder.map(userId => ({
        userId,
        wins: Number(selectedWins[userId] || 0),
      }));
      const created = await recordSession(sessionDate, results, selectedGameId);
      setIsReviewOpen(false);
      navigate(`/session/${created.id}`);
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to submit session.');
      setIsReviewOpen(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 animate-fadeIn">
      {/* Editorial Header */}
      <div className="border-b-4 border-deep-black pb-3">
        <p className="font-mono text-xs uppercase tracking-widest text-deep-black/60 font-bold">
          SESSION ENTRY LOG
        </p>
        <h1 className="font-display font-black text-4xl sm:text-5xl uppercase tracking-tighter text-deep-black">
          NEW SESSION
        </h1>
      </div>

      {errorMessage && (
        <div className="p-4 bg-deep-black text-white border-2 border-deep-black shadow-brutal flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-primary shrink-0" />
          <span className="font-mono text-xs uppercase tracking-wider">{errorMessage}</span>
        </div>
      )}

      {duplicateSession && (
        <div className="p-4 bg-warm-cream border-2 border-deep-black shadow-brutal text-deep-black space-y-1">
          <p className="font-display font-black text-xs uppercase tracking-wider text-muted-gold">
            WARNING: POTENTIAL DUPLICATE DATE
          </p>
          <p className="font-mono text-xs text-deep-black/80">
            A {selectedGameName} session is already logged on <strong>{sessionDate}</strong>.
          </p>
        </div>
      )}

      {/* Main Form */}
      <form
        onSubmit={handleReviewClick}
        className="border-4 border-deep-black bg-warm-cream p-5 sm:p-6 shadow-brutal-lg space-y-6"
      >
        {/* 1. Select Game / League (Box Selector — No Dropdown) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between">
            <label className="font-mono text-xs font-black uppercase tracking-wider text-deep-black flex items-center gap-2">
              <Gamepad2 className="w-4 h-4" /> 1. SELECT GAME / LEAGUE
            </label>
            <button
              type="button"
              onClick={() => setShowAddGame(!showAddGame)}
              className="font-mono text-[11px] font-black uppercase underline cursor-pointer"
            >
              {showAddGame ? 'CANCEL' : '+ ADD GAME'}
            </button>
          </div>

          {showAddGame && (
            <div className="flex gap-2 pb-1">
              <input
                type="text"
                placeholder="e.g. UNO, DART, 29"
                value={newGameName}
                onChange={(e) => setNewGameName(e.target.value)}
                className="flex-1 border-2 border-deep-black bg-white px-3 py-2 font-display font-black uppercase text-xs focus:outline-none"
              />
              <SecondaryButton
                type="button"
                onClick={handleAddGame}
                className="bg-deep-black text-primary"
              >
                ADD
              </SecondaryButton>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {games.length === 0 ? (
              <p className="font-mono text-xs text-deep-black/60">
                No games yet. Click "+ ADD GAME" above to create one.
              </p>
            ) : (
              games.map(game => {
                const isSelected = selectedGameId === game.id;
                return (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => setSelectedGameId(game.id)}
                    className={`px-4 py-2.5 font-display font-black text-sm uppercase tracking-wider border-2 border-deep-black transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-deep-black text-primary shadow-brutal-sm'
                        : 'bg-white text-deep-black hover:bg-primary/30'
                    }`}
                  >
                    {game.name}
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* 2. Session Date */}
        <div>
          <label className="block font-mono text-xs font-black uppercase tracking-wider text-deep-black mb-2 flex items-center gap-2">
            <Calendar className="w-4 h-4" /> 2. SESSION DATE
          </label>
          <input
            type="date"
            value={sessionDate}
            onChange={(e) => setSessionDate(e.target.value)}
            className="w-full font-mono font-black text-base p-3 border-2 border-deep-black bg-white text-deep-black shadow-brutal-sm focus:outline-none"
            required
          />
        </div>

        {/* 3. Select Players (Box Selector — No Dropdown) */}
        <div className="space-y-2.5">
          <label className="block font-mono text-xs font-black uppercase tracking-wider text-deep-black flex items-center gap-2">
            <Users className="w-4 h-4" /> 3. SELECT PLAYERS ({selectedOrder.length} SELECTED)
          </label>

          <div className="flex flex-wrap gap-2">
            {players.map(player => {
              const isSelected = selectedOrder.includes(player.id);
              return (
                <button
                  key={player.id}
                  type="button"
                  onClick={() => togglePlayer(player.id)}
                  className={`px-4 py-2.5 font-display font-black text-sm uppercase tracking-wider border-2 border-deep-black transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-deep-black text-white shadow-brutal-sm'
                      : 'bg-white text-deep-black hover:bg-primary/30'
                  }`}
                >
                  {player.display_name}
                  {player.id === user?.id ? ' (YOU)' : ''}
                </button>
              );
            })}
          </div>
        </div>

        {/* 4. Realtime Selected Players & Win Count Inputs */}
        {selectedOrder.length > 0 && (
          <div className="space-y-3 pt-2 border-t-2 border-deep-black">
            <label className="block font-mono text-xs font-black uppercase tracking-wider text-deep-black">
              4. ENTER WINS FOR SELECTED PLAYERS
            </label>

            <div className="space-y-2.5">
              {selectedOrder.map(playerId => {
                const prof = players.find(p => p.id === playerId);
                const wins = selectedWins[playerId] || 0;
                return (
                  <div
                    key={playerId}
                    className="flex items-center justify-between gap-3 p-3 border-2 border-deep-black bg-white shadow-brutal-sm"
                  >
                    <span className="font-display font-black text-base uppercase text-deep-black truncate">
                      {prof?.display_name || 'Player'}
                    </span>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPlayerWins(playerId, wins - 1)}
                        className="w-9 h-9 border-2 border-deep-black bg-warm-cream hover:bg-deep-black hover:text-white flex items-center justify-center font-black transition cursor-pointer"
                        aria-label="Decrease wins"
                      >
                        <Minus className="w-4 h-4" />
                      </button>

                      <input
                        type="number"
                        min="0"
                        value={wins}
                        onChange={(e) => setPlayerWins(playerId, parseInt(e.target.value) || 0)}
                        className="w-16 h-9 border-2 border-deep-black bg-warm-cream text-center font-mono font-black text-lg text-deep-black focus:outline-none"
                      />

                      <button
                        type="button"
                        onClick={() => setPlayerWins(playerId, wins + 1)}
                        className="w-9 h-9 border-2 border-deep-black bg-deep-black text-primary hover:bg-neutral-900 flex items-center justify-center font-black transition cursor-pointer"
                        aria-label="Increase wins"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Total Matches Summary */}
        <div className="p-4 border-2 border-deep-black bg-deep-black text-white flex items-center justify-between shadow-brutal-sm">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-widest text-primary font-bold">
              {selectedGameName || 'GAME'}
            </p>
            <p className="font-display font-black text-lg uppercase tracking-tight">
              TOTAL MATCHES
            </p>
          </div>
          <div className="font-display font-black text-4xl text-primary leading-none">
            {totalMatches}
          </div>
        </div>

        {/* Submit Button */}
        <PrimaryButton type="submit">SUBMIT SESSION →</PrimaryButton>
      </form>

      {/* Review Modal */}
      {isReviewOpen && (
        <div className="fixed inset-0 bg-deep-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-warm-cream border-4 border-deep-black p-6 shadow-brutal-lg max-w-md w-full space-y-5 animate-scaleIn">
            <div className="border-b-2 border-deep-black pb-2">
              <span className="font-mono text-[10px] font-black uppercase text-deep-black/60">
                CONFIRM SUBMISSION
              </span>
              <h2 className="font-display font-black text-2xl uppercase tracking-tight">
                {selectedGameName} • {sessionDate}
              </h2>
            </div>

            <div className="border-2 border-deep-black bg-white p-4 space-y-2 font-mono text-xs">
              <div className="flex justify-between">
                <span className="opacity-70">TOTAL MATCHES:</span>
                <span className="font-black text-base">{totalMatches}</span>
              </div>
              <div className="pt-2 border-t border-deep-black/20 space-y-1">
                {selectedOrder.map(id => {
                  const prof = players.find(p => p.id === id);
                  return (
                    <div key={id} className="flex justify-between">
                      <span className="font-bold uppercase">{prof?.display_name || 'Player'}:</span>
                      <span className="font-black">{selectedWins[id] || 0} WINS</span>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="flex gap-3">
              <SecondaryButton
                type="button"
                onClick={() => setIsReviewOpen(false)}
                className="flex-1 bg-white hover:bg-neutral-100"
              >
                EDIT
              </SecondaryButton>
              <PrimaryButton
                type="button"
                onClick={handleFinalSubmit}
                disabled={isSubmitting}
                className="flex-1"
              >
                {isSubmitting ? 'SAVING...' : 'CONFIRM & SUBMIT'}
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
