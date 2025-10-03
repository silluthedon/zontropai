import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, Session } from '@supabase/supabase-js';
import { supabase, UserProfile } from '../../lib/supabase';

interface AuthContextType {
  user: User | null;
  profile: UserProfile | null;
  session: Session | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  updateProfile: (updates: Partial<UserProfile>) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Get initial session
    supabase.auth.getSession().then(({ data: { session } }) => {
      console.log('🔄 Initial session check:', session ? `Found session for ${session.user?.email}` : 'No session');
      setSession(session);
      setUser(session?.user ?? null);
      if (session?.user) {
        console.log('👤 Setting user:', session.user.email);
        fetchProfile(session.user.id);
      } else {
        setLoading(false);
      }
    });

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange(async (event, session) => {
      console.log('🔄 Auth state change:', event, session ? `Session for ${session.user?.email}` : 'No session');
      setSession(session);
      setUser(session?.user ?? null);
      
      if (session?.user) {
        console.log('👤 Auth change - Setting user:', session.user.email);
        await fetchProfile(session.user.id);
      } else {
        console.log('👤 Auth change - Clearing user');
        setProfile(null);
        setLoading(false);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  const fetchProfile = async (userId: string) => {
    try {
      setLoading(true);
      console.log('🔄 AuthContext - Fetching profile for user:', userId);
      
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('id', userId)
        .single();

      if (error) {
        console.log('⚠️ AuthContext - Profile not found, creating new one:', error);
        // Create profile if it doesn't exist
        const { data: newProfile, error: insertError } = await supabase
          .from('user_profiles')
          .insert([{
            id: userId,
            full_name: '',
            phone: '+880',
            address: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          }])
          .select()
          .single();
        
        if (insertError) {
          console.error('❌ AuthContext - Error creating profile:', insertError);
          // Create minimal profile as fallback
          setProfile({
            id: userId,
            full_name: '',
            phone: '+880',
            address: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        } else {
          console.log('✅ AuthContext - Profile created successfully:', newProfile);
          setProfile(newProfile);
        }
      } else {
        console.log('✅ AuthContext - Profile fetched successfully:', data);
        setProfile(data);
      }
    } catch (error) {
      console.error('❌ AuthContext - Profile fetch error:', error);
      // Create a minimal profile object if all else fails
      setProfile({
        id: userId,
        full_name: '',
        phone: '+880',
        address: '',
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  };

  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      console.log('Starting signup process for:', email);
      
      // Check for rate limiting before attempting signup
      const lastSignupAttempt = localStorage.getItem('last_signup_attempt');
      const now = Date.now();
      
      if (lastSignupAttempt) {
        const timeSinceLastAttempt = now - parseInt(lastSignupAttempt);
        const minWaitTime = 30000; // 30 seconds
        
        if (timeSinceLastAttempt < minWaitTime) {
          const remainingTime = Math.ceil((minWaitTime - timeSinceLastAttempt) / 1000);
          throw new Error(`Please wait ${remainingTime} seconds before trying again.`);
        }
      }
      
      // Record this signup attempt
      localStorage.setItem('last_signup_attempt', now.toString());
      
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: {
            full_name: fullName,
          },
          emailRedirectTo: undefined,
        },
      });

      if (error) {
        console.error('Signup error:', error);
        throw error;
      }

      console.log('Signup successful:', data);

      // If user is created successfully
      if (data.user) {
        console.log('User and session created, setting up profile...');
        setUser(data.user);
        if (data.session) {
          setSession(data.session);
        }
        
        // Create profile manually with better error handling
        try {
          const { data: profileData, error: profileError } = await supabase
            .from('user_profiles')
            .upsert([{
              id: data.user.id,
              full_name: fullName,
              phone: '+880',
              address: '',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }], {
              onConflict: 'id',
              ignoreDuplicates: false,
            })
            .select()
            .single();
          
          if (profileError) {
            console.log('Profile upsert failed, trying direct insert:', profileError);
            
            // Try direct insert as fallback
            const { error: insertError } = await supabase
              .from('user_profiles')
              .insert([{
                id: data.user.id,
                full_name: fullName,
                phone: '+880',
                address: '',
                created_at: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              }]);
            
            if (insertError) {
              console.log('Direct insert also failed, using fallback profile:', insertError);
            }
            
            // Set fallback profile
            setProfile({
              id: data.user.id,
              full_name: fullName,
              phone: '+880',
              address: '',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            });
          } else {
            console.log('Profile created successfully:', profileData);
            setProfile(profileData);
          }
        } catch (profileError) {
          console.log('Profile setup error, using fallback:', profileError);
          setProfile({
            id: data.user.id,
            full_name: fullName,
            phone: '+880',
            address: '',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
        }
        
        // Clear the signup attempt timestamp on success
        localStorage.removeItem('last_signup_attempt');
      }

    } catch (error) {
      console.error('Signup process error:', error);
      throw error;
    }
  };

  const signIn = async (email: string, password: string) => {
    try {
    console.log('Starting signin process for:', email);
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('Login error:', error);
      throw error;
    }

    console.log('Login successful:', data);

    // Set user session and fetch profile
    if (data.user) {
      console.log('Setting user and session...');
      setUser(data.user);
      setSession(data.session);
      await fetchProfile(data.user.id);
      console.log('Profile fetch completed');
    }
    } catch (error) {
      console.error('Sign in process error:', error);
      throw error;
    }
  };

  const signOut = async () => {
    try {
      console.log('Signing out user...');
      
      // Clear local state first
      setUser(null);
      setProfile(null);
      setSession(null);
      
      // Clear any cached data
      localStorage.removeItem('zontropati_cart');
      localStorage.removeItem('zontropati-auth-token');
      
      const { error } = await supabase.auth.signOut();
      if (error) {
        console.warn('Signout warning (but continuing):', error);
        // Don't throw error, just log it
      }
      
      console.log('User signed out successfully');
    } catch (error) {
      console.warn('Signout process warning:', error);
      // Don't throw error, just clear state
      setUser(null);
      setProfile(null);
      setSession(null);
      localStorage.removeItem('zontropati_cart');
      localStorage.removeItem('zontropati-auth-token');
    }
  };

  const updateProfile = async (updates: Partial<UserProfile>) => {
    if (!user) throw new Error('No user logged in');

    try {
      console.log('Updating profile for user:', user.id, updates);
      
      // Strategy 1: Try upsert first
      const { data: upsertData, error: upsertError } = await supabase
        .from('user_profiles')
        .upsert([{
          id: user.id,
          ...updates,
          updated_at: new Date().toISOString(),
        }], {
          onConflict: 'id',
          ignoreDuplicates: false
        })
        .select()
        .single();

      if (upsertError) {
        console.log('Upsert failed, trying direct update:', upsertError);
        
        // Strategy 2: Try direct update
        const { data: updateData, error: updateError } = await supabase
          .from('user_profiles')
          .update({
            ...updates,
            updated_at: new Date().toISOString(),
          })
          .eq('id', user.id)
          .select()
          .single();
          
        if (updateError) {
          console.log('Update failed, trying insert:', updateError);
          
          // Strategy 3: Try insert
          const { data: insertData, error: insertError } = await supabase
            .from('user_profiles')
            .insert([{
              id: user.id,
              full_name: updates.full_name || '',
              phone: updates.phone || '+880',
              address: updates.address || '',
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString(),
            }])
            .select()
            .single();
            
          if (insertError) {
            console.error('All update strategies failed:', insertError);
            throw new Error('Failed to update profile. Please try again.');
          }
          
          if (insertData) {
            setProfile(insertData);
          }
        } else if (updateData) {
          setProfile(updateData);
        }
      } else if (upsertData) {
        setProfile(upsertData);
      }

      console.log('Profile updated successfully');
    } catch (error) {
      console.error('Update profile process error:', error);
      throw error;
    }
  };

  const refreshProfile = async () => {
    if (user) {
      console.log('Refreshing profile for user:', user.id);
      await fetchProfile(user.id);
    }
  };

  const value = {
    user,
    profile,
    session,
    loading,
    signUp,
    signIn,
    signOut,
    updateProfile,
    refreshProfile,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};