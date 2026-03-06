type SubmitButtonProps = {
  onClick: () => void;
};

function SubmitButton({onClick}: SubmitButtonProps){
    return (
        <div>
            <button type="button" onClick={onClick}>Közzététel</button>
        </div>
    );
}

export default SubmitButton;