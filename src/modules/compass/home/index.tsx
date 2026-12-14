import React, {useRef, useEffect, useState} from 'react';
import {
  ScrollView,
  View,
  Keyboard,
  Platform,
  KeyboardAvoidingView,
} from 'react-native';
import MainWrapper from 'src/modules/core/components/wrapper/MainWrapper';
import {RFValue} from 'react-native-responsive-fontsize';
import {Separator, Text} from 'src/modules/core/ui-library';
import BackButton from 'src/modules/core/components/back-button';
import {DayListItem, NavigationPropsType} from 'src/utils/types';
import {
  tertiaryGradientColorList,
} from 'src/consts/arrays';
import DayPicker from 'src/modules/todo/components/day-picker';
import CompassScore from '../components/compass-info-card';
import CompassItem from '../components/compass-item-card';
import { compassStyles as styles } from './index.styles';
import moment from 'moment';
import { Compass } from 'src/models/compass/compass';
import useFetch from 'src/config/api/hooks/useFetch';
import { compassService } from 'src/config/api/services/compass-service';
import usePost from 'src/config/api/hooks/usePost';

const CompassHome = (props: NavigationPropsType) => {
    const scrollViewRef = useRef(null);
    const fromDate = moment().subtract(7, 'days').format('YYYY-MM-DD'); //one week ago
    const toDate = moment().format('YYYY-MM-DD') //set to today's date
    const [selectedDate, setSelectedDate] = useState<DayListItem>({
        title: 'All',
        date: moment.utc(toDate),
    });
    const DEFAULT_COMPASS: Compass = {
        date: selectedDate.date?.toISOString()!,
        virtue1: 'Professionalism',
        virtue2: 'Dedication',
        virtue3: 'Effort',
        virtue1Score: 0,
        virtue2Score: 0,
        virtue3Score: 0,
        virtue1Note: null,
        virtue2Note: null,
        virtue3Note: null,
        overallScore: 0
    };
    const [currentCompass, setCurrentCompass] = useState<Compass>(DEFAULT_COMPASS);
    const [compassData, setCompassData] = useState<Compass[]>([]);
    const {data} = useFetch(() => compassService.getUserCompass(fromDate, toDate), true);
    const {
        postData
    } = usePost(() => compassService.postCompass({...currentCompass, date: moment(currentCompass.date).format('YYYY-MM-DD'), overallScore: currentCompass.virtue1Score + currentCompass.virtue2Score + currentCompass.virtue3Score}));
    const {navigation} = props;
    // Tracks unsaved edits so the compass is only posted after the user changes it.
    const hasUnsavedChangesRef = useRef(false);

    const handleChange = (value: string | number, key: keyof Compass) => {
        hasUnsavedChangesRef.current = true;
        setCurrentCompass({...currentCompass, [key]: value});
    };
    const saveUnsavedChanges = () => {
        if (!hasUnsavedChangesRef.current) return;
        hasUnsavedChangesRef.current = false;
        postData();
    };
    const handleExit = () => {
        navigation.goBack();
        saveUnsavedChanges();
    };

    useEffect(() => {
        const keyboardDidShowListener = Keyboard.addListener(
        'keyboardDidShow',
        () => {
            scrollViewRef.current?.scrollTo({y: 260, animated: true});
        },
        );

        return () => {
        keyboardDidShowListener.remove();
        };
    }, []);

    useEffect(() => {
        if(data) setCompassData(data);
    }, [data])

    useEffect(() => {
        //save edits made to the previously selected date, then update state
        saveUnsavedChanges();

        setCompassData(prev => {
            const index = prev.findIndex(d => d.date === currentCompass.date);

            if(index !== -1){
                //update existing compass
                const updated = [...prev];
                updated[index] = currentCompass;
                return updated;
            } else {
                //add new compass
                return [...prev, currentCompass];
            }
        })
    }, [selectedDate]);

    useEffect(() => {
        const formattedDate = selectedDate.date?.format('YYYY-MM-DD');

        if(compassData && compassData.length > 0){
            const currentCompass = compassData.find(data => formattedDate === data.date);

            if(!currentCompass){
                setCurrentCompass(DEFAULT_COMPASS);
                return;
            }

            setCurrentCompass(currentCompass);
        }
    }, [compassData]);

  return (
    <MainWrapper colorArray={tertiaryGradientColorList}>
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={{flex: 1}}
            >
            <ScrollView style={styles.container} ref={scrollViewRef}>
                <View style={styles.navigationBarContainer}>
                    <BackButton
                    style={styles.backButton}
                    onPress={handleExit}
                    />
                    <Text variant="paragraph">{'Compass'}</Text>
                </View>
                <Separator height={RFValue(24)} />
                <DayPicker onItemPressed={() => {}} behindDays selectedDate={selectedDate} setSelectedDate={setSelectedDate}/>
                <Separator height={RFValue(24)} />
                <CompassScore segments={[currentCompass.virtue1Score, currentCompass.virtue2Score, currentCompass.virtue3Score]} currentCompass={currentCompass}/>
                <Separator height={RFValue(24)} />
                <Text variant="body1" style={styles.virtueText}>{'Virtues'}</Text>
                <Separator height={RFValue(8)} />
                    <CompassItem
                        name={currentCompass.virtue1}
                        value={currentCompass.virtue1Score}
                        setValue={(value) => handleChange(value, 'virtue1Score')}
                        note={currentCompass.virtue1Note ?? ''}
                        setNote={(value) => handleChange(value, 'virtue1Note')}
                    />
                    <CompassItem
                        name={currentCompass.virtue2}
                        value={currentCompass.virtue2Score}
                        setValue={(value) => handleChange(value, 'virtue2Score')}
                        note={currentCompass.virtue2Note ?? ''}
                        setNote={(value) => handleChange(value, 'virtue2Note')}
                    />
                    <CompassItem
                        name={currentCompass.virtue3}
                        value={currentCompass.virtue3Score}
                        setValue={(value) => handleChange(value, 'virtue3Score')}
                        note={currentCompass.virtue3Note ?? ''}
                        setNote={(value) => handleChange(value, 'virtue3Note')}
                    />
                <Separator height={RFValue(220)} />
            </ScrollView>
        </KeyboardAvoidingView>
    </MainWrapper>
  );
};

export default CompassHome;